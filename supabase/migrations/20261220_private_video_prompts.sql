-- Service-role only: no public bucket and no client access policies.
insert into storage.buckets (id, name, public, file_size_limit)
values ('video-prompts', 'video-prompts', false, 4000000)
on conflict (id) do update set public = false, file_size_limit = 4000000;

insert into storage.buckets (id, name, public, file_size_limit)
values ('video-metadata', 'video-metadata', false, 10000000)
on conflict (id) do update set public = false, file_size_limit = 10000000;
