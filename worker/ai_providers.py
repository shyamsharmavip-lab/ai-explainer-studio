"""Bounded script-generation routing. Secrets and raw provider responses never enter diagnostics."""
import json
import os
import random
import re
import signal
import threading
import time
from contextlib import contextmanager
from dataclasses import dataclass
import requests
from pydantic import ValidationError
from google.genai import types

DEFAULT_GEMINI_MODELS = ("gemini-3.5-flash-lite", "gemini-3.8-flash")
MODEL_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$")

class GenerationError(RuntimeError):
    """Safe, actionable error suitable for the job UI."""

class DeadlineExceeded(TimeoutError):
    pass

class ProviderProblem(Exception):
    def __init__(self, category, status=None, retry_after=0):
        self.category, self.status, self.retry_after = category, status, retry_after
        super().__init__(category)

def bounded_int(name, default, low, high):
    try: return max(low, min(high, int(os.getenv(name) or default)))
    except ValueError: return default

def sdk_options(seconds):
    # The SDK must not perform hidden retries, including long Retry-After sleeps.
    return types.HttpOptions(timeout=max(1, int(seconds*1000)), retry_options=types.HttpRetryOptions(attempts=1))

@contextmanager
def wall_timeout(seconds):
    """Hard wall-clock limit on the Linux Actions runner; HTTP timeout remains on other platforms."""
    if not hasattr(signal, "setitimer") or threading.current_thread() is not threading.main_thread():
        yield
        return
    old = signal.getsignal(signal.SIGALRM)
    old_delay, old_period = signal.getitimer(signal.ITIMER_REAL)
    if old_delay:
        # Do not supersede an outer budget.
        seconds = min(seconds, old_delay)
    started = time.monotonic()
    def alarm(*_):
        raise DeadlineExceeded("Provider request exceeded its time budget")
    signal.signal(signal.SIGALRM, alarm)
    signal.setitimer(signal.ITIMER_REAL, max(.001, seconds))
    try: yield
    finally:
        signal.setitimer(signal.ITIMER_REAL, 0)
        signal.signal(signal.SIGALRM, old)
        if old_delay:
            signal.setitimer(signal.ITIMER_REAL, max(.001, old_delay-(time.monotonic()-started)), old_period)

def retry_after(headers):
    try: return max(0, float(headers.get("Retry-After", 0)))
    except (ValueError, TypeError, AttributeError): return 0

def classify_status(status, after=0):
    if status in (401,403): return ProviderProblem("authentication_or_permission",status)
    if status == 404: return ProviderProblem("model_not_available",status)
    if status == 429: return ProviderProblem("rate_limited",status,after)
    if status in (503,529): return ProviderProblem("overloaded",status,after)
    if status in (408,504): return ProviderProblem("timeout",status,after)
    if status in (500,502) or 500 <= status < 600: return ProviderProblem("server_error",status,after)
    if status in (400,413,422): return ProviderProblem("request_or_model_incompatible",status)
    return ProviderProblem("provider_error",status)

def classify(exc):
    if isinstance(exc,ProviderProblem): return exc
    if isinstance(exc,(TimeoutError,requests.exceptions.Timeout)): return ProviderProblem("timeout")
    if isinstance(exc,(requests.exceptions.ConnectionError,ConnectionError)): return ProviderProblem("connection_error")
    if isinstance(exc,(ValidationError,ValueError,KeyError,IndexError,TypeError,AttributeError)): return ProviderProblem("invalid_output")
    response=getattr(exc,"response",None)
    code=getattr(exc,"code",None) or getattr(exc,"status_code",None) or getattr(response,"status_code",None)
    if isinstance(code,int) and 400<=code<=599:
        return classify_status(code,retry_after(getattr(response,"headers",{})))
    # SDK transport errors don't necessarily subclass requests exceptions.
    name=type(exc).__name__.lower()
    if "timeout" in name: return ProviderProblem("timeout")
    if any(v in name for v in ("connect","network","transport","protocol")): return ProviderProblem("connection_error")
    return ProviderProblem("provider_error")

def _post(url,headers,payload,timeout):
    res=requests.post(url,headers=headers,json=payload,timeout=(min(5,timeout),timeout),allow_redirects=False)
    if not 200<=res.status_code<300:
        raise classify_status(res.status_code,retry_after(res.headers))
    return res.json()

def _gemini(client,model,prompt,schema,timeout):
    config={"http_options":sdk_options(timeout),"max_output_tokens":32768}
    if schema: config.update(response_mime_type="application/json", response_schema=schema)
    res=client.models.generate_content(model=model,contents=prompt,config=config)
    feedback=getattr(res,"prompt_feedback",None)
    if getattr(feedback,"block_reason",None) and str(feedback.block_reason).split(".")[-1] not in ("BLOCK_REASON_UNSPECIFIED","UNSPECIFIED","0"):
        raise ProviderProblem("refused")
    for candidate in getattr(res,"candidates",[]) or []:
        reason=str(getattr(candidate,"finish_reason","")).split(".")[-1]
        if reason in ("SAFETY","RECITATION","BLOCKLIST","PROHIBITED_CONTENT","SPII","MODEL_ARMOR"):
            raise ProviderProblem("refused")
        if reason=="MAX_TOKENS": raise ProviderProblem("invalid_output")
    return res.text

def _openai(key,model,prompt,schema,timeout):
    # JSON mode (validated locally) offers broader model compatibility than a strict schema subset.
    if schema: prompt+="\nReturn exactly one JSON object matching this JSON Schema:\n"+json.dumps(schema.model_json_schema(),ensure_ascii=False)
    body={"model":model,"messages":[{"role":"user","content":prompt}],"max_completion_tokens":32768,"store":False}
    if schema: body["response_format"]={"type":"json_object"}
    data=_post("https://api.openai.com/v1/chat/completions",{"Authorization":"Bearer "+key},body,timeout)
    choice=data["choices"][0]; message=choice["message"]
    if message.get("refusal") or choice.get("finish_reason")=="content_filter": raise ProviderProblem("refused")
    if choice.get("finish_reason")=="length": raise ProviderProblem("invalid_output")
    return message.get("content")

def _anthropic(key,model,prompt,schema,timeout):
    body={"model":model,"max_tokens":32768,"messages":[{"role":"user","content":prompt}]}
    if schema:
        body.update(tools=[{"name":"submit_video_plan","description":"Return the complete video plan.","input_schema":schema.model_json_schema()}],tool_choice={"type":"tool","name":"submit_video_plan"})
    result=_post("https://api.anthropic.com/v1/messages",{"x-api-key":key,"anthropic-version":"2023-06-01"},body,timeout)
    if result.get("stop_reason")=="refusal": raise ProviderProblem("refused")
    if result.get("stop_reason")=="max_tokens": raise ProviderProblem("invalid_output")
    if schema:
        return next((c["input"] for c in result["content"] if c.get("type")=="tool_use" and c.get("name")=="submit_video_plan"),None)
    return "\n".join(c["text"] for c in result["content"] if c.get("type")=="text")

@dataclass(frozen=True)
class Target:
    provider: str
    model: str
    call: object

def configured_targets(gemini_client):
    targets=[]
    raw=os.getenv("GEMINI_MODELS","").strip()
    models=(raw.split(",") if raw else DEFAULT_GEMINI_MODELS)
    clean=list(dict.fromkeys(m.strip().removeprefix("models/") for m in models if MODEL_ID.fullmatch(m.strip().removeprefix("models/"))))[:4]
    if gemini_client is not None:
        targets.extend(Target("gemini",m,lambda p,s,t,m=m:_gemini(gemini_client,m,p,s,t)) for m in clean)
    # Explicit opt-in prevents accidental transfer to another provider or API spending.
    requested=list(dict.fromkeys(os.getenv("AI_FALLBACK_PROVIDERS","").lower().replace(" ","").split(",")))
    for provider in requested:
        if provider not in ("openai","anthropic"): continue
        key=os.getenv("OPENAI_API_KEY" if provider=="openai" else "ANTHROPIC_API_KEY","").strip()
        model=os.getenv("OPENAI_MODEL" if provider=="openai" else "ANTHROPIC_MODEL","").strip()
        if not key or not MODEL_ID.fullmatch(model):
            print(f"[AI] {provider} fallback skipped: configure API key and model ID.",flush=True)
            continue
        fn=_openai if provider=="openai" else _anthropic
        targets.append(Target(provider,model,lambda p,s,t,fn=fn,key=key,m=model:fn(key,m,p,s,t)))
    return targets

TRANSIENT={"overloaded","rate_limited","timeout","connection_error","server_error","invalid_output","provider_error"}
class Router:
    """One deadline shared by long-prompt summaries and initial planning; no unbounded model discovery."""
    def __init__(self,targets,*,budget=None,request_timeout=None,clock=time.monotonic,sleep=time.sleep,random_uniform=random.uniform):
        self.targets=list(targets)
        self.budget=budget if budget is not None else bounded_int("AI_GENERATION_BUDGET_SECONDS",180,30,900)
        self.request_timeout=request_timeout if request_timeout is not None else bounded_int("AI_REQUEST_TIMEOUT_SECONDS",40,5,120)
        self.clock,self.sleep,self.random_uniform=clock,sleep,random_uniform
        self.deadline=None
        self.last_success=None
        self.failures=[]
        self.disabled_providers=set()
        self.disabled_models=set()

    def reset_budget(self):
        self.deadline=None

    def remaining(self):
        if self.deadline is None: self.deadline=self.clock()+self.budget
        return max(0,self.deadline-self.clock())

    def generate(self,prompt,schema=None,validator=None):
        if not self.targets:
            raise GenerationError("No configured AI provider. Set GEMINI_API_KEY or opt in to an alternate provider, or use Manual script mode.")
        summary_errors=[]
        # First pass rotates across distinct models/providers; only one later pass for transient failures.
        eligible=self.targets[:]
        if self.last_success:
            # Stick to the last working model within this job, especially for multi-chunk prompts.
            selected=(self.last_success["provider"],self.last_success["model"])
            eligible.sort(key=lambda t:(t.provider,t.model)!=selected)
        for pass_no in (1,2):
            retry=[]
            retry_wait=0
            for idx,target in enumerate(eligible):
                ident=(target.provider,target.model)
                if target.provider in self.disabled_providers or ident in self.disabled_models: continue
                remaining=self.remaining()
                if remaining<.05: break
                # Reserve time for remaining distinct targets, including optional fallbacks.
                pending=sum(1 for x in eligible[idx:] if x.provider not in self.disabled_providers and (x.provider,x.model) not in self.disabled_models)
                timeout=min(self.request_timeout,remaining/max(1,pending))
                if timeout<.05: break
                print(f"[AI] {target.provider}/{target.model} pass {pass_no}, timeout {timeout:.1f}s",flush=True)
                try:
                    with wall_timeout(timeout):
                        raw=target.call(prompt,schema,timeout)
                        if schema:
                            parsed=schema.model_validate_json(raw) if isinstance(raw,str) else schema.model_validate(raw)
                            value=parsed.model_dump()
                        else:
                            if not isinstance(raw,str) or not raw.strip(): raise ValueError("Empty response")
                            value=raw.strip()
                        if validator is not None: value=validator(value)
                    self.last_success={"provider":target.provider,"model":target.model}
                    print(f"[AI] Selected {target.provider}/{target.model}",flush=True)
                    return value
                except Exception as exc:
                    issue=classify(exc)
                    if issue.category=="refused":
                        raise GenerationError("The provider declined this prompt. Review your script or prompt; no alternate provider was called to bypass the refusal.") from None
                    summary={"provider":target.provider,"model":target.model,"category":issue.category,"status":issue.status}
                    self.failures.append(summary);summary_errors.append(summary)
                    print(f"[AI] {target.provider}/{target.model}: {issue.category}"+(f" (HTTP {issue.status})" if issue.status else ""),flush=True)
                    if issue.category=="authentication_or_permission": self.disabled_providers.add(target.provider)
                    elif issue.category in ("model_not_available","request_or_model_incompatible"): self.disabled_models.add(ident)
                    elif issue.category in TRANSIENT and issue.retry_after<=4:
                        retry.append(target)
                        retry_wait=max(retry_wait,issue.retry_after)
            if pass_no==1 and retry and self.remaining()>max(2,retry_wait)+.1:
                self.sleep(max(retry_wait,min(self.remaining()/2,2+self.random_uniform(0,1))))
                eligible=retry
            else: break
        cats={e["category"] for e in summary_errors}
        statuses=sorted({e["status"] for e in summary_errors if e["status"]})
        detail=", ".join(str(c) for c in statuses) or ", ".join(sorted(cats)) or "deadline"
        if "overloaded" in cats: advice="Provider is overloaded. Try again later or use Manual script mode."
        elif "rate_limited" in cats: advice="Check API rate limits/billing; retry later or use Manual script mode."
        elif "authentication_or_permission" in cats: advice="Check repository API secrets and provider permissions."
        elif "model_not_available" in cats or "request_or_model_incompatible" in cats: advice="Check configured model IDs and supported output formats."
        elif "invalid_output" in cats: advice="The provider returned an invalid or incomplete plan. Try a shorter prompt or use Manual script mode."
        else: advice="Try again later or use Manual script mode."
        raise GenerationError(f"AI script unavailable ({detail}); bounded attempts exhausted. {advice}")
