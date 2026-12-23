-- Permissions only: no table, column or row is changed or removed.
-- Apply AFTER the app version that draws names on the server (/api/secret-santa/draw) is live.

-- Secret Santa: nobody may read who drew whom, or write it, except the server.
revoke all on public.secret_santa_participants from anon, authenticated;
grant select (id, group_id, user_id, wishlist_url, created_at) on public.secret_santa_participants to authenticated;
grant insert (group_id, user_id, wishlist_url) on public.secret_santa_participants to authenticated;
grant update (wishlist_url) on public.secret_santa_participants to authenticated;

-- Anonymous questions: the receiver must not be able to read who asked.
revoke all on public.santa_qa_messages from anon, authenticated;
grant select (id, group_id, receiver_user_id, question, answer, created_at, answered_at) on public.santa_qa_messages to authenticated;
grant insert (group_id, giver_user_id, receiver_user_id, question) on public.santa_qa_messages to authenticated;
grant update (answer, answered_at) on public.santa_qa_messages to authenticated;

-- Fixed search path, so these functions can't be pointed at look-alike tables.
alter function public.update_total_contributed() set search_path = public, pg_temp;
alter function public.set_updated_at() set search_path = public, pg_temp;
alter function public.handle_new_user_settings() set search_path = public, pg_temp;
alter function public.check_is_group_member(uuid, uuid) set search_path = public, pg_temp;
alter function public.get_extension_wishlists(text) set search_path = public, pg_temp;
alter function public.add_extension_item(text, uuid, text, text, text, numeric) set search_path = public, pg_temp;

-- Not meant to be called from outside. (The access rules of signed-in users still need the second one.)
revoke execute on function public.handle_new_user_settings() from public, anon, authenticated;
revoke execute on function public.check_is_group_member(uuid, uuid) from public, anon;
grant execute on function public.check_is_group_member(uuid, uuid) to authenticated;
