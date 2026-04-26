export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      analytics_events: {
        Row: {
          created_at: string
          event_name: string
          id: string
          path: string | null
          properties: Json
          referrer: string | null
          session_id: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          event_name: string
          id?: string
          path?: string | null
          properties?: Json
          referrer?: string | null
          session_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          event_name?: string
          id?: string
          path?: string | null
          properties?: Json
          referrer?: string | null
          session_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      caste_requests: {
        Row: {
          admin_notes: string | null
          created_at: string
          id: string
          region: string | null
          religion: string
          requested_by: string | null
          requested_name: string
          status: Database["public"]["Enums"]["caste_request_status"]
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string
          id?: string
          region?: string | null
          religion: string
          requested_by?: string | null
          requested_name: string
          status?: Database["public"]["Enums"]["caste_request_status"]
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          id?: string
          region?: string | null
          religion?: string
          requested_by?: string | null
          requested_name?: string
          status?: Database["public"]["Enums"]["caste_request_status"]
        }
        Relationships: []
      }
      castes: {
        Row: {
          created_at: string
          id: string
          is_approved: boolean
          name: string
          region: string | null
          religion: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_approved?: boolean
          name: string
          region?: string | null
          religion: string
        }
        Update: {
          created_at?: string
          id?: string
          is_approved?: boolean
          name?: string
          region?: string | null
          religion?: string
        }
        Relationships: []
      }
      cities: {
        Row: {
          created_at: string
          id: string
          name: string
          state_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          state_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          state_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cities_state_id_fkey"
            columns: ["state_id"]
            isOneToOne: false
            referencedRelation: "states"
            referencedColumns: ["id"]
          },
        ]
      }
      countries: {
        Row: {
          code: string
          created_at: string
          dial_code: string
          id: string
          name: string
          sort_order: number
        }
        Insert: {
          code: string
          created_at?: string
          dial_code: string
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          code?: string
          created_at?: string
          dial_code?: string
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      hidden_profiles: {
        Row: {
          created_at: string
          hidden_profile_id: string
          id: string
          owner_profile_id: string
        }
        Insert: {
          created_at?: string
          hidden_profile_id: string
          id?: string
          owner_profile_id: string
        }
        Update: {
          created_at?: string
          hidden_profile_id?: string
          id?: string
          owner_profile_id?: string
        }
        Relationships: []
      }
      nakshatras: {
        Row: {
          id: string
          name: string
          sort_order: number
        }
        Insert: {
          id?: string
          name: string
          sort_order: number
        }
        Update: {
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      partner_preferences: {
        Row: {
          age_max: number | null
          age_min: number | null
          caste_ids: string[] | null
          countries: string[] | null
          created_at: string
          diet_pref: Database["public"]["Enums"]["diet_type"] | null
          educations: string[] | null
          height_max_cm: number | null
          height_min_cm: number | null
          id: string
          marital_statuses:
            | Database["public"]["Enums"]["marital_status_type"][]
            | null
          mother_tongues: string[] | null
          physical_statuses:
            | Database["public"]["Enums"]["physical_status_type"][]
            | null
          profile_id: string
          religions: string[] | null
          updated_at: string
        }
        Insert: {
          age_max?: number | null
          age_min?: number | null
          caste_ids?: string[] | null
          countries?: string[] | null
          created_at?: string
          diet_pref?: Database["public"]["Enums"]["diet_type"] | null
          educations?: string[] | null
          height_max_cm?: number | null
          height_min_cm?: number | null
          id?: string
          marital_statuses?:
            | Database["public"]["Enums"]["marital_status_type"][]
            | null
          mother_tongues?: string[] | null
          physical_statuses?:
            | Database["public"]["Enums"]["physical_status_type"][]
            | null
          profile_id: string
          religions?: string[] | null
          updated_at?: string
        }
        Update: {
          age_max?: number | null
          age_min?: number | null
          caste_ids?: string[] | null
          countries?: string[] | null
          created_at?: string
          diet_pref?: Database["public"]["Enums"]["diet_type"] | null
          educations?: string[] | null
          height_max_cm?: number | null
          height_min_cm?: number | null
          id?: string
          marital_statuses?:
            | Database["public"]["Enums"]["marital_status_type"][]
            | null
          mother_tongues?: string[] | null
          physical_statuses?:
            | Database["public"]["Enums"]["physical_status_type"][]
            | null
          profile_id?: string
          religions?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_preferences_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "my_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_preferences_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_preferences_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_interests: {
        Row: {
          created_at: string
          id: string
          message: string | null
          receiver_profile_id: string
          sender_profile_id: string
          status: Database["public"]["Enums"]["interest_status"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          message?: string | null
          receiver_profile_id: string
          sender_profile_id: string
          status?: Database["public"]["Enums"]["interest_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string | null
          receiver_profile_id?: string
          sender_profile_id?: string
          status?: Database["public"]["Enums"]["interest_status"]
          updated_at?: string
        }
        Relationships: []
      }
      profile_photos: {
        Row: {
          created_at: string
          id: string
          is_primary: boolean
          profile_id: string
          sort_order: number
          storage_path: string
          thumb_path: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          is_primary?: boolean
          profile_id: string
          sort_order?: number
          storage_path: string
          thumb_path?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_primary?: boolean
          profile_id?: string
          sort_order?: number
          storage_path?: string
          thumb_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profile_photos_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "my_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_photos_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_photos_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_reports: {
        Row: {
          admin_notes: string | null
          created_at: string
          details: string | null
          id: string
          reason: Database["public"]["Enums"]["report_reason"]
          reported_profile_id: string
          reporter_user_id: string
          status: Database["public"]["Enums"]["report_status"]
          updated_at: string
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string
          details?: string | null
          id?: string
          reason: Database["public"]["Enums"]["report_reason"]
          reported_profile_id: string
          reporter_user_id: string
          status?: Database["public"]["Enums"]["report_status"]
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          details?: string | null
          id?: string
          reason?: Database["public"]["Enums"]["report_reason"]
          reported_profile_id?: string
          reporter_user_id?: string
          status?: Database["public"]["Enums"]["report_status"]
          updated_at?: string
        }
        Relationships: []
      }
      profile_shortlists: {
        Row: {
          created_at: string
          id: string
          owner_profile_id: string
          shortlisted_profile_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          owner_profile_id: string
          shortlisted_profile_id: string
        }
        Update: {
          created_at?: string
          id?: string
          owner_profile_id?: string
          shortlisted_profile_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          about_me: string | null
          annual_income: string | null
          birth_city: string | null
          birth_country: string | null
          birth_state: string | null
          birth_time: string | null
          caste_id: string | null
          chart_style: Database["public"]["Enums"]["chart_style_type"] | null
          city: string | null
          contact_visibility: Database["public"]["Enums"]["contact_visibility"]
          country: string | null
          created_at: string
          diet: Database["public"]["Enums"]["diet_type"] | null
          dob: string | null
          drinking: Database["public"]["Enums"]["habit_type"] | null
          education: string | null
          employer: string | null
          family_status: string | null
          family_type: Database["public"]["Enums"]["family_type"] | null
          father_occupation: string | null
          full_name: string | null
          gender: Database["public"]["Enums"]["gender_type"] | null
          gothra: string | null
          height_cm: number | null
          id: string
          is_active: boolean
          is_paid_member: boolean
          kuja_dosham: Database["public"]["Enums"]["kuja_dosham_type"] | null
          last_active_at: string
          marital_status:
            | Database["public"]["Enums"]["marital_status_type"]
            | null
          mobile_country_code: string | null
          mobile_number: string | null
          mother_occupation: string | null
          mother_tongue: string | null
          onboarding_step: number
          paid_member_until: string | null
          photo_visibility: Database["public"]["Enums"]["photo_visibility"]
          physical_status:
            | Database["public"]["Enums"]["physical_status_type"]
            | null
          profession: string | null
          profile_code: string
          profile_complete_pct: number
          profile_for: Database["public"]["Enums"]["profile_for_type"] | null
          profile_visibility: Database["public"]["Enums"]["profile_visibility"]
          raasi: string | null
          referral_code: string | null
          referred_by_code: string | null
          religion: string | null
          siblings: string | null
          smoking: Database["public"]["Enums"]["habit_type"] | null
          star: string | null
          state: string | null
          sub_caste: string | null
          updated_at: string
          user_id: string
          verification_notes: string | null
          verification_status: Database["public"]["Enums"]["verification_status"]
        }
        Insert: {
          about_me?: string | null
          annual_income?: string | null
          birth_city?: string | null
          birth_country?: string | null
          birth_state?: string | null
          birth_time?: string | null
          caste_id?: string | null
          chart_style?: Database["public"]["Enums"]["chart_style_type"] | null
          city?: string | null
          contact_visibility?: Database["public"]["Enums"]["contact_visibility"]
          country?: string | null
          created_at?: string
          diet?: Database["public"]["Enums"]["diet_type"] | null
          dob?: string | null
          drinking?: Database["public"]["Enums"]["habit_type"] | null
          education?: string | null
          employer?: string | null
          family_status?: string | null
          family_type?: Database["public"]["Enums"]["family_type"] | null
          father_occupation?: string | null
          full_name?: string | null
          gender?: Database["public"]["Enums"]["gender_type"] | null
          gothra?: string | null
          height_cm?: number | null
          id?: string
          is_active?: boolean
          is_paid_member?: boolean
          kuja_dosham?: Database["public"]["Enums"]["kuja_dosham_type"] | null
          last_active_at?: string
          marital_status?:
            | Database["public"]["Enums"]["marital_status_type"]
            | null
          mobile_country_code?: string | null
          mobile_number?: string | null
          mother_occupation?: string | null
          mother_tongue?: string | null
          onboarding_step?: number
          paid_member_until?: string | null
          photo_visibility?: Database["public"]["Enums"]["photo_visibility"]
          physical_status?:
            | Database["public"]["Enums"]["physical_status_type"]
            | null
          profession?: string | null
          profile_code?: string
          profile_complete_pct?: number
          profile_for?: Database["public"]["Enums"]["profile_for_type"] | null
          profile_visibility?: Database["public"]["Enums"]["profile_visibility"]
          raasi?: string | null
          referral_code?: string | null
          referred_by_code?: string | null
          religion?: string | null
          siblings?: string | null
          smoking?: Database["public"]["Enums"]["habit_type"] | null
          star?: string | null
          state?: string | null
          sub_caste?: string | null
          updated_at?: string
          user_id: string
          verification_notes?: string | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
        }
        Update: {
          about_me?: string | null
          annual_income?: string | null
          birth_city?: string | null
          birth_country?: string | null
          birth_state?: string | null
          birth_time?: string | null
          caste_id?: string | null
          chart_style?: Database["public"]["Enums"]["chart_style_type"] | null
          city?: string | null
          contact_visibility?: Database["public"]["Enums"]["contact_visibility"]
          country?: string | null
          created_at?: string
          diet?: Database["public"]["Enums"]["diet_type"] | null
          dob?: string | null
          drinking?: Database["public"]["Enums"]["habit_type"] | null
          education?: string | null
          employer?: string | null
          family_status?: string | null
          family_type?: Database["public"]["Enums"]["family_type"] | null
          father_occupation?: string | null
          full_name?: string | null
          gender?: Database["public"]["Enums"]["gender_type"] | null
          gothra?: string | null
          height_cm?: number | null
          id?: string
          is_active?: boolean
          is_paid_member?: boolean
          kuja_dosham?: Database["public"]["Enums"]["kuja_dosham_type"] | null
          last_active_at?: string
          marital_status?:
            | Database["public"]["Enums"]["marital_status_type"]
            | null
          mobile_country_code?: string | null
          mobile_number?: string | null
          mother_occupation?: string | null
          mother_tongue?: string | null
          onboarding_step?: number
          paid_member_until?: string | null
          photo_visibility?: Database["public"]["Enums"]["photo_visibility"]
          physical_status?:
            | Database["public"]["Enums"]["physical_status_type"]
            | null
          profession?: string | null
          profile_code?: string
          profile_complete_pct?: number
          profile_for?: Database["public"]["Enums"]["profile_for_type"] | null
          profile_visibility?: Database["public"]["Enums"]["profile_visibility"]
          raasi?: string | null
          referral_code?: string | null
          referred_by_code?: string | null
          religion?: string | null
          siblings?: string | null
          smoking?: Database["public"]["Enums"]["habit_type"] | null
          star?: string | null
          state?: string | null
          sub_caste?: string | null
          updated_at?: string
          user_id?: string
          verification_notes?: string | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
        }
        Relationships: [
          {
            foreignKeyName: "profiles_caste_id_fkey"
            columns: ["caste_id"]
            isOneToOne: false
            referencedRelation: "castes"
            referencedColumns: ["id"]
          },
        ]
      }
      raasis: {
        Row: {
          id: string
          name: string
          sort_order: number
        }
        Insert: {
          id?: string
          name: string
          sort_order: number
        }
        Update: {
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      referrals: {
        Row: {
          created_at: string
          id: string
          referred_email: string | null
          referred_user_id: string | null
          referrer_user_id: string
          source: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          referred_email?: string | null
          referred_user_id?: string | null
          referrer_user_id: string
          source?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          referred_email?: string | null
          referred_user_id?: string | null
          referrer_user_id?: string
          source?: string | null
        }
        Relationships: []
      }
      states: {
        Row: {
          country_code: string
          created_at: string
          id: string
          name: string
        }
        Insert: {
          country_code: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          country_code?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "states_country_code_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["code"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      my_profile: {
        Row: {
          about_me: string | null
          annual_income: string | null
          birth_city: string | null
          birth_country: string | null
          birth_state: string | null
          birth_time: string | null
          caste_id: string | null
          chart_style: Database["public"]["Enums"]["chart_style_type"] | null
          city: string | null
          contact_visibility:
            | Database["public"]["Enums"]["contact_visibility"]
            | null
          country: string | null
          created_at: string | null
          diet: Database["public"]["Enums"]["diet_type"] | null
          dob: string | null
          drinking: Database["public"]["Enums"]["habit_type"] | null
          education: string | null
          employer: string | null
          family_status: string | null
          family_type: Database["public"]["Enums"]["family_type"] | null
          father_occupation: string | null
          full_name: string | null
          gender: Database["public"]["Enums"]["gender_type"] | null
          gothra: string | null
          height_cm: number | null
          id: string | null
          is_active: boolean | null
          kuja_dosham: Database["public"]["Enums"]["kuja_dosham_type"] | null
          last_active_at: string | null
          marital_status:
            | Database["public"]["Enums"]["marital_status_type"]
            | null
          mobile_country_code: string | null
          mobile_number: string | null
          mother_occupation: string | null
          mother_tongue: string | null
          onboarding_step: number | null
          photo_visibility:
            | Database["public"]["Enums"]["photo_visibility"]
            | null
          physical_status:
            | Database["public"]["Enums"]["physical_status_type"]
            | null
          profession: string | null
          profile_code: string | null
          profile_complete_pct: number | null
          profile_for: Database["public"]["Enums"]["profile_for_type"] | null
          profile_visibility:
            | Database["public"]["Enums"]["profile_visibility"]
            | null
          raasi: string | null
          religion: string | null
          siblings: string | null
          smoking: Database["public"]["Enums"]["habit_type"] | null
          star: string | null
          state: string | null
          sub_caste: string | null
          updated_at: string | null
          user_id: string | null
          verification_notes: string | null
          verification_status:
            | Database["public"]["Enums"]["verification_status"]
            | null
        }
        Insert: {
          about_me?: string | null
          annual_income?: string | null
          birth_city?: string | null
          birth_country?: string | null
          birth_state?: string | null
          birth_time?: string | null
          caste_id?: string | null
          chart_style?: Database["public"]["Enums"]["chart_style_type"] | null
          city?: string | null
          contact_visibility?:
            | Database["public"]["Enums"]["contact_visibility"]
            | null
          country?: string | null
          created_at?: string | null
          diet?: Database["public"]["Enums"]["diet_type"] | null
          dob?: string | null
          drinking?: Database["public"]["Enums"]["habit_type"] | null
          education?: string | null
          employer?: string | null
          family_status?: string | null
          family_type?: Database["public"]["Enums"]["family_type"] | null
          father_occupation?: string | null
          full_name?: string | null
          gender?: Database["public"]["Enums"]["gender_type"] | null
          gothra?: string | null
          height_cm?: number | null
          id?: string | null
          is_active?: boolean | null
          kuja_dosham?: Database["public"]["Enums"]["kuja_dosham_type"] | null
          last_active_at?: string | null
          marital_status?:
            | Database["public"]["Enums"]["marital_status_type"]
            | null
          mobile_country_code?: string | null
          mobile_number?: string | null
          mother_occupation?: string | null
          mother_tongue?: string | null
          onboarding_step?: number | null
          photo_visibility?:
            | Database["public"]["Enums"]["photo_visibility"]
            | null
          physical_status?:
            | Database["public"]["Enums"]["physical_status_type"]
            | null
          profession?: string | null
          profile_code?: string | null
          profile_complete_pct?: number | null
          profile_for?: Database["public"]["Enums"]["profile_for_type"] | null
          profile_visibility?:
            | Database["public"]["Enums"]["profile_visibility"]
            | null
          raasi?: string | null
          religion?: string | null
          siblings?: string | null
          smoking?: Database["public"]["Enums"]["habit_type"] | null
          star?: string | null
          state?: string | null
          sub_caste?: string | null
          updated_at?: string | null
          user_id?: string | null
          verification_notes?: string | null
          verification_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
        }
        Update: {
          about_me?: string | null
          annual_income?: string | null
          birth_city?: string | null
          birth_country?: string | null
          birth_state?: string | null
          birth_time?: string | null
          caste_id?: string | null
          chart_style?: Database["public"]["Enums"]["chart_style_type"] | null
          city?: string | null
          contact_visibility?:
            | Database["public"]["Enums"]["contact_visibility"]
            | null
          country?: string | null
          created_at?: string | null
          diet?: Database["public"]["Enums"]["diet_type"] | null
          dob?: string | null
          drinking?: Database["public"]["Enums"]["habit_type"] | null
          education?: string | null
          employer?: string | null
          family_status?: string | null
          family_type?: Database["public"]["Enums"]["family_type"] | null
          father_occupation?: string | null
          full_name?: string | null
          gender?: Database["public"]["Enums"]["gender_type"] | null
          gothra?: string | null
          height_cm?: number | null
          id?: string | null
          is_active?: boolean | null
          kuja_dosham?: Database["public"]["Enums"]["kuja_dosham_type"] | null
          last_active_at?: string | null
          marital_status?:
            | Database["public"]["Enums"]["marital_status_type"]
            | null
          mobile_country_code?: string | null
          mobile_number?: string | null
          mother_occupation?: string | null
          mother_tongue?: string | null
          onboarding_step?: number | null
          photo_visibility?:
            | Database["public"]["Enums"]["photo_visibility"]
            | null
          physical_status?:
            | Database["public"]["Enums"]["physical_status_type"]
            | null
          profession?: string | null
          profile_code?: string | null
          profile_complete_pct?: number | null
          profile_for?: Database["public"]["Enums"]["profile_for_type"] | null
          profile_visibility?:
            | Database["public"]["Enums"]["profile_visibility"]
            | null
          raasi?: string | null
          religion?: string | null
          siblings?: string | null
          smoking?: Database["public"]["Enums"]["habit_type"] | null
          star?: string | null
          state?: string | null
          sub_caste?: string | null
          updated_at?: string | null
          user_id?: string | null
          verification_notes?: string | null
          verification_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_caste_id_fkey"
            columns: ["caste_id"]
            isOneToOne: false
            referencedRelation: "castes"
            referencedColumns: ["id"]
          },
        ]
      }
      public_profiles: {
        Row: {
          about_me: string | null
          annual_income: string | null
          birth_city: string | null
          birth_country: string | null
          birth_state: string | null
          birth_time: string | null
          caste_id: string | null
          chart_style: Database["public"]["Enums"]["chart_style_type"] | null
          city: string | null
          contact_visibility:
            | Database["public"]["Enums"]["contact_visibility"]
            | null
          country: string | null
          created_at: string | null
          diet: Database["public"]["Enums"]["diet_type"] | null
          dob: string | null
          drinking: Database["public"]["Enums"]["habit_type"] | null
          education: string | null
          employer: string | null
          family_status: string | null
          family_type: Database["public"]["Enums"]["family_type"] | null
          father_occupation: string | null
          full_name: string | null
          gender: Database["public"]["Enums"]["gender_type"] | null
          gothra: string | null
          height_cm: number | null
          id: string | null
          is_active: boolean | null
          is_paid_member: boolean | null
          kuja_dosham: Database["public"]["Enums"]["kuja_dosham_type"] | null
          last_active_at: string | null
          marital_status:
            | Database["public"]["Enums"]["marital_status_type"]
            | null
          mother_occupation: string | null
          mother_tongue: string | null
          photo_visibility:
            | Database["public"]["Enums"]["photo_visibility"]
            | null
          physical_status:
            | Database["public"]["Enums"]["physical_status_type"]
            | null
          profession: string | null
          profile_code: string | null
          profile_complete_pct: number | null
          profile_for: Database["public"]["Enums"]["profile_for_type"] | null
          profile_visibility:
            | Database["public"]["Enums"]["profile_visibility"]
            | null
          raasi: string | null
          religion: string | null
          siblings: string | null
          smoking: Database["public"]["Enums"]["habit_type"] | null
          star: string | null
          state: string | null
          sub_caste: string | null
          updated_at: string | null
          user_id: string | null
          verification_status:
            | Database["public"]["Enums"]["verification_status"]
            | null
        }
        Insert: {
          about_me?: string | null
          annual_income?: string | null
          birth_city?: string | null
          birth_country?: string | null
          birth_state?: string | null
          birth_time?: string | null
          caste_id?: string | null
          chart_style?: Database["public"]["Enums"]["chart_style_type"] | null
          city?: string | null
          contact_visibility?:
            | Database["public"]["Enums"]["contact_visibility"]
            | null
          country?: string | null
          created_at?: string | null
          diet?: Database["public"]["Enums"]["diet_type"] | null
          dob?: string | null
          drinking?: Database["public"]["Enums"]["habit_type"] | null
          education?: string | null
          employer?: string | null
          family_status?: string | null
          family_type?: Database["public"]["Enums"]["family_type"] | null
          father_occupation?: string | null
          full_name?: string | null
          gender?: Database["public"]["Enums"]["gender_type"] | null
          gothra?: string | null
          height_cm?: number | null
          id?: string | null
          is_active?: boolean | null
          is_paid_member?: boolean | null
          kuja_dosham?: Database["public"]["Enums"]["kuja_dosham_type"] | null
          last_active_at?: string | null
          marital_status?:
            | Database["public"]["Enums"]["marital_status_type"]
            | null
          mother_occupation?: string | null
          mother_tongue?: string | null
          photo_visibility?:
            | Database["public"]["Enums"]["photo_visibility"]
            | null
          physical_status?:
            | Database["public"]["Enums"]["physical_status_type"]
            | null
          profession?: string | null
          profile_code?: string | null
          profile_complete_pct?: number | null
          profile_for?: Database["public"]["Enums"]["profile_for_type"] | null
          profile_visibility?:
            | Database["public"]["Enums"]["profile_visibility"]
            | null
          raasi?: string | null
          religion?: string | null
          siblings?: string | null
          smoking?: Database["public"]["Enums"]["habit_type"] | null
          star?: string | null
          state?: string | null
          sub_caste?: string | null
          updated_at?: string | null
          user_id?: string | null
          verification_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
        }
        Update: {
          about_me?: string | null
          annual_income?: string | null
          birth_city?: string | null
          birth_country?: string | null
          birth_state?: string | null
          birth_time?: string | null
          caste_id?: string | null
          chart_style?: Database["public"]["Enums"]["chart_style_type"] | null
          city?: string | null
          contact_visibility?:
            | Database["public"]["Enums"]["contact_visibility"]
            | null
          country?: string | null
          created_at?: string | null
          diet?: Database["public"]["Enums"]["diet_type"] | null
          dob?: string | null
          drinking?: Database["public"]["Enums"]["habit_type"] | null
          education?: string | null
          employer?: string | null
          family_status?: string | null
          family_type?: Database["public"]["Enums"]["family_type"] | null
          father_occupation?: string | null
          full_name?: string | null
          gender?: Database["public"]["Enums"]["gender_type"] | null
          gothra?: string | null
          height_cm?: number | null
          id?: string | null
          is_active?: boolean | null
          is_paid_member?: boolean | null
          kuja_dosham?: Database["public"]["Enums"]["kuja_dosham_type"] | null
          last_active_at?: string | null
          marital_status?:
            | Database["public"]["Enums"]["marital_status_type"]
            | null
          mother_occupation?: string | null
          mother_tongue?: string | null
          photo_visibility?:
            | Database["public"]["Enums"]["photo_visibility"]
            | null
          physical_status?:
            | Database["public"]["Enums"]["physical_status_type"]
            | null
          profession?: string | null
          profile_code?: string | null
          profile_complete_pct?: number | null
          profile_for?: Database["public"]["Enums"]["profile_for_type"] | null
          profile_visibility?:
            | Database["public"]["Enums"]["profile_visibility"]
            | null
          raasi?: string | null
          religion?: string | null
          siblings?: string | null
          smoking?: Database["public"]["Enums"]["habit_type"] | null
          star?: string | null
          state?: string | null
          sub_caste?: string | null
          updated_at?: string | null
          user_id?: string | null
          verification_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_caste_id_fkey"
            columns: ["caste_id"]
            isOneToOne: false
            referencedRelation: "castes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      can_view_photos: { Args: { _profile_id: string }; Returns: boolean }
      generate_profile_code: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_profile_viewable: { Args: { _profile_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      caste_request_status: "pending" | "approved" | "rejected"
      chart_style_type: "south_indian" | "north_indian" | "east_indian"
      contact_visibility: "hidden" | "premium_only"
      diet_type:
        | "vegetarian"
        | "non_vegetarian"
        | "eggetarian"
        | "vegan"
        | "jain"
      family_type: "nuclear" | "joint"
      gender_type: "male" | "female" | "other"
      habit_type: "never" | "occasionally" | "regularly"
      interest_status: "pending" | "accepted" | "declined" | "withdrawn"
      kuja_dosham_type: "yes" | "no" | "dont_know"
      marital_status_type:
        | "never_married"
        | "divorced"
        | "widowed"
        | "awaiting_divorce"
      photo_visibility: "public" | "members_only" | "on_request"
      physical_status_type: "normal" | "physically_challenged"
      profile_for_type:
        | "self"
        | "son"
        | "daughter"
        | "sister"
        | "brother"
        | "relative"
        | "friend"
      profile_visibility: "public" | "members_only" | "hidden"
      report_reason:
        | "fake_profile"
        | "inappropriate_photos"
        | "harassment"
        | "spam"
        | "married_or_engaged"
        | "other"
      report_status: "open" | "reviewing" | "resolved" | "dismissed"
      verification_status: "pending" | "verified" | "rejected"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
      caste_request_status: ["pending", "approved", "rejected"],
      chart_style_type: ["south_indian", "north_indian", "east_indian"],
      contact_visibility: ["hidden", "premium_only"],
      diet_type: [
        "vegetarian",
        "non_vegetarian",
        "eggetarian",
        "vegan",
        "jain",
      ],
      family_type: ["nuclear", "joint"],
      gender_type: ["male", "female", "other"],
      habit_type: ["never", "occasionally", "regularly"],
      interest_status: ["pending", "accepted", "declined", "withdrawn"],
      kuja_dosham_type: ["yes", "no", "dont_know"],
      marital_status_type: [
        "never_married",
        "divorced",
        "widowed",
        "awaiting_divorce",
      ],
      photo_visibility: ["public", "members_only", "on_request"],
      physical_status_type: ["normal", "physically_challenged"],
      profile_for_type: [
        "self",
        "son",
        "daughter",
        "sister",
        "brother",
        "relative",
        "friend",
      ],
      profile_visibility: ["public", "members_only", "hidden"],
      report_reason: [
        "fake_profile",
        "inappropriate_photos",
        "harassment",
        "spam",
        "married_or_engaged",
        "other",
      ],
      report_status: ["open", "reviewing", "resolved", "dismissed"],
      verification_status: ["pending", "verified", "rejected"],
    },
  },
} as const
