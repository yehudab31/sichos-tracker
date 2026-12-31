/*
  # Keep every account private

  Shared bookshelf links were removed, so nobody needs to read anyone else's
  progress, stars or profile. People still read and change their own through
  the existing "own" policies.
*/

DROP POLICY IF EXISTS "Public can read progress by user_id" ON public.user_sicha_progress;
DROP POLICY IF EXISTS "Public can read stars by user_id" ON public.user_sicha_stars;
DROP POLICY IF EXISTS "Public can read public profiles" ON public.profiles;
DROP POLICY IF EXISTS "Authenticated can read all profiles" ON public.profiles;
