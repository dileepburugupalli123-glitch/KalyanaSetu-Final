-- Helper function to calculate age (required for the matching RPC)
CREATE OR REPLACE FUNCTION age_from_dob(dob DATE)
RETURNS INTEGER AS $$
BEGIN
    RETURN floor(extract(year from age(now(), dob)));
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE FUNCTION get_personalized_matches(p_my_profile_id UUID, p_limit INT DEFAULT 8)
RETURNS TABLE (
    id UUID,
    profile_code TEXT,
    full_name TEXT,
    gender TEXT,
    dob DATE,
    height_cm INT,
    religion TEXT,
    caste_id UUID,
    mother_tongue TEXT,
    country TEXT,
    city TEXT,
    state TEXT,
    marital_status TEXT,
    physical_status TEXT,
    diet TEXT,
    education TEXT,
    profession TEXT,
    employer TEXT,
    annual_income TEXT,
    family_type TEXT,
    family_status TEXT,
    father_occupation TEXT,
    mother_occupation TEXT,
    siblings TEXT,
    about_me TEXT,
    profile_complete_pct INT,
    verification_status TEXT,
    is_active BOOLEAN,
    is_paid_member BOOLEAN,
    last_active_at TIMESTAMPTZ,
    photo_visibility TEXT,
    profile_visibility TEXT,
    contact_visibility TEXT,
    star TEXT,
    raasi TEXT,
    kuja_dosham TEXT,
    birth_time TEXT,
    birth_country TEXT,
    birth_state TEXT,
    birth_city TEXT,
    chart_style TEXT,
    user_id UUID,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    referred_by_code TEXT,
    referral_code TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
    my_prefs partner_preferences;
    my_profile profiles;
BEGIN
    SELECT * INTO my_profile FROM profiles WHERE id = p_my_profile_id;
    SELECT * INTO my_prefs FROM partner_preferences WHERE profile_id = p_my_profile_id;

    IF my_profile IS NULL OR my_prefs IS NULL THEN
        RETURN QUERY SELECT * FROM public_profiles WHERE FALSE;
        RETURN;
    END IF;

    RETURN QUERY
    SELECT
        p.id, p.profile_code, p.full_name, p.gender, p.dob, p.height_cm, p.religion, p.caste_id, p.mother_tongue, p.country, p.city, p.state, p.marital_status, p.physical_status, p.diet, p.education, p.profession, p.employer, p.annual_income, p.family_type, p.family_status, p.father_occupation, p.mother_occupation, p.siblings, p.about_me, p.profile_complete_pct, p.verification_status, p.is_active, p.is_paid_member, p.last_active_at, p.photo_visibility, p.profile_visibility, p.contact_visibility, p.star, p.raasi, p.kuja_dosham, p.birth_time, p.birth_country, p.birth_state, p.birth_city, p.chart_style, p.user_id, p.created_at, p.updated_at, p.referred_by_code, p.referral_code
    FROM
        profiles p
    WHERE
        p.id != p_my_profile_id
        AND p.is_active = TRUE
        AND p.verification_status = 'verified'
        AND p.profile_visibility != 'hidden'
        AND NOT EXISTS (
            SELECT 1 FROM profile_interests
            WHERE sender_profile_id = p_my_profile_id
            AND receiver_profile_id = p.id
            AND status IN ('pending', 'accepted')
        )
        AND NOT EXISTS (
            SELECT 1 FROM hidden_profiles
            WHERE owner_profile_id = p_my_profile_id
            AND hidden_profile_id = p.id
        )
        AND (my_prefs.age_min IS NULL OR age_from_dob(p.dob) >= my_prefs.age_min)
        AND (my_prefs.age_max IS NULL OR age_from_dob(p.dob) <= my_prefs.age_max)
        AND (my_prefs.height_min_cm IS NULL OR p.height_cm >= my_prefs.height_min_cm)
        AND (my_prefs.height_max_cm IS NULL OR p.height_cm <= my_prefs.height_max_cm)
        AND (my_prefs.religions IS NULL OR p.religion = ANY(my_prefs.religions))
        AND (my_prefs.caste_ids IS NULL OR p.caste_id = ANY(my_prefs.caste_ids))
        AND (my_prefs.mother_tongues IS NULL OR p.mother_tongue = ANY(my_prefs.mother_tongues))
        AND (my_prefs.countries IS NULL OR p.country = ANY(my_prefs.countries))
        AND (my_prefs.marital_statuses IS NULL OR p.marital_status = ANY(my_prefs.marital_statuses))
        AND (my_prefs.physical_statuses IS NULL OR p.physical_status = ANY(my_prefs.physical_statuses))
        AND (my_prefs.diet_pref IS NULL OR p.diet = my_prefs.diet_pref)
        AND (my_prefs.educations IS NULL OR p.education = ANY(my_prefs.educations))
    ORDER BY
        p.last_active_at DESC
    LIMIT p_limit;
END;
$$;