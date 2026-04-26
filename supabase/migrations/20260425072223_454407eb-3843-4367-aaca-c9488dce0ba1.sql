-- Interest status enum
CREATE TYPE public.interest_status AS ENUM ('pending', 'accepted', 'declined', 'withdrawn');

-- Interests: directional, sender -> receiver
CREATE TABLE public.profile_interests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_profile_id UUID NOT NULL,
  receiver_profile_id UUID NOT NULL,
  status public.interest_status NOT NULL DEFAULT 'pending',
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT no_self_interest CHECK (sender_profile_id <> receiver_profile_id),
  UNIQUE (sender_profile_id, receiver_profile_id)
);

CREATE INDEX idx_interests_sender ON public.profile_interests(sender_profile_id, status);
CREATE INDEX idx_interests_receiver ON public.profile_interests(receiver_profile_id, status);

ALTER TABLE public.profile_interests ENABLE ROW LEVEL SECURITY;

-- Sender can view & manage their sent interest
CREATE POLICY "Sender can view sent interests"
ON public.profile_interests FOR SELECT TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = sender_profile_id AND p.user_id = auth.uid())
);

CREATE POLICY "Sender can create interest"
ON public.profile_interests FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = sender_profile_id AND p.user_id = auth.uid())
  AND public.is_profile_viewable(receiver_profile_id)
);

CREATE POLICY "Sender can withdraw their interest"
ON public.profile_interests FOR UPDATE TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = sender_profile_id AND p.user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = sender_profile_id AND p.user_id = auth.uid())
);

-- Receiver can view & respond
CREATE POLICY "Receiver can view received interests"
ON public.profile_interests FOR SELECT TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = receiver_profile_id AND p.user_id = auth.uid())
);

CREATE POLICY "Receiver can respond"
ON public.profile_interests FOR UPDATE TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = receiver_profile_id AND p.user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = receiver_profile_id AND p.user_id = auth.uid())
);

CREATE TRIGGER interests_set_updated_at
BEFORE UPDATE ON public.profile_interests
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Shortlists: owner -> shortlisted profile, private
CREATE TABLE public.profile_shortlists (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_profile_id UUID NOT NULL,
  shortlisted_profile_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT no_self_shortlist CHECK (owner_profile_id <> shortlisted_profile_id),
  UNIQUE (owner_profile_id, shortlisted_profile_id)
);

CREATE INDEX idx_shortlists_owner ON public.profile_shortlists(owner_profile_id);

ALTER TABLE public.profile_shortlists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner can manage own shortlist"
ON public.profile_shortlists FOR ALL TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = owner_profile_id AND p.user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = owner_profile_id AND p.user_id = auth.uid())
);