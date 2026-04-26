-- Enums
CREATE TYPE public.profile_for_type AS ENUM ('self','son','daughter','sister','brother','relative','friend');
CREATE TYPE public.physical_status_type AS ENUM ('normal','physically_challenged');
CREATE TYPE public.kuja_dosham_type AS ENUM ('yes','no','dont_know');
CREATE TYPE public.chart_style_type AS ENUM ('south_indian','north_indian','east_indian');

-- Add columns to profiles
ALTER TABLE public.profiles
  ADD COLUMN mobile_country_code TEXT,
  ADD COLUMN mobile_number TEXT,
  ADD COLUMN profile_for public.profile_for_type DEFAULT 'self',
  ADD COLUMN physical_status public.physical_status_type DEFAULT 'normal',
  ADD COLUMN star TEXT,
  ADD COLUMN raasi TEXT,
  ADD COLUMN gothra TEXT,
  ADD COLUMN kuja_dosham public.kuja_dosham_type,
  ADD COLUMN birth_time TIME,
  ADD COLUMN birth_country TEXT,
  ADD COLUMN birth_state TEXT,
  ADD COLUMN birth_city TEXT,
  ADD COLUMN chart_style public.chart_style_type DEFAULT 'south_indian';

CREATE UNIQUE INDEX profiles_mobile_unique
  ON public.profiles (mobile_country_code, mobile_number)
  WHERE mobile_number IS NOT NULL;

-- Lookup tables
CREATE TABLE public.countries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  dial_code TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.states (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code TEXT NOT NULL REFERENCES public.countries(code) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (country_code, name)
);
CREATE INDEX idx_states_country ON public.states(country_code);

CREATE TABLE public.cities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  state_id UUID NOT NULL REFERENCES public.states(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (state_id, name)
);
CREATE INDEX idx_cities_state ON public.cities(state_id);

CREATE TABLE public.nakshatras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  sort_order INT NOT NULL
);

CREATE TABLE public.raasis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  sort_order INT NOT NULL
);

ALTER TABLE public.countries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.states    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cities    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nakshatras ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.raasis     ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view countries"  ON public.countries  FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "Anyone can view states"     ON public.states     FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "Anyone can view cities"     ON public.cities     FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "Anyone can view nakshatras" ON public.nakshatras FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "Anyone can view raasis"     ON public.raasis     FOR SELECT TO authenticated, anon USING (true);

CREATE POLICY "Admins manage countries"  ON public.countries  FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Admins manage states"     ON public.states     FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Admins manage cities"     ON public.cities     FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Admins manage nakshatras" ON public.nakshatras FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Admins manage raasis"     ON public.raasis     FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));

-- Seed countries (India + NRI)
INSERT INTO public.countries (code,name,dial_code,sort_order) VALUES
('IN','India','+91',1),
('US','United States','+1',2),
('GB','United Kingdom','+44',3),
('CA','Canada','+1',4),
('AU','Australia','+61',5),
('AE','United Arab Emirates','+971',6),
('SG','Singapore','+65',7);

-- Seed Indian states (28 states + 8 UTs)
INSERT INTO public.states (country_code,name) VALUES
('IN','Andhra Pradesh'),('IN','Arunachal Pradesh'),('IN','Assam'),('IN','Bihar'),
('IN','Chhattisgarh'),('IN','Goa'),('IN','Gujarat'),('IN','Haryana'),
('IN','Himachal Pradesh'),('IN','Jharkhand'),('IN','Karnataka'),('IN','Kerala'),
('IN','Madhya Pradesh'),('IN','Maharashtra'),('IN','Manipur'),('IN','Meghalaya'),
('IN','Mizoram'),('IN','Nagaland'),('IN','Odisha'),('IN','Punjab'),
('IN','Rajasthan'),('IN','Sikkim'),('IN','Tamil Nadu'),('IN','Telangana'),
('IN','Tripura'),('IN','Uttar Pradesh'),('IN','Uttarakhand'),('IN','West Bengal'),
('IN','Andaman and Nicobar Islands'),('IN','Chandigarh'),
('IN','Dadra and Nagar Haveli and Daman and Diu'),('IN','Delhi'),
('IN','Jammu and Kashmir'),('IN','Ladakh'),('IN','Lakshadweep'),('IN','Puducherry');

-- Seed NRI states (top regions)
INSERT INTO public.states (country_code,name) VALUES
('US','California'),('US','New York'),('US','Texas'),('US','New Jersey'),('US','Illinois'),('US','Washington'),('US','Massachusetts'),('US','Georgia'),('US','Virginia'),('US','Florida'),
('GB','England'),('GB','Scotland'),('GB','Wales'),('GB','Northern Ireland'),
('CA','Ontario'),('CA','British Columbia'),('CA','Alberta'),('CA','Quebec'),('CA','Manitoba'),
('AU','New South Wales'),('AU','Victoria'),('AU','Queensland'),('AU','Western Australia'),('AU','South Australia'),
('AE','Dubai'),('AE','Abu Dhabi'),('AE','Sharjah'),('AE','Ajman'),
('SG','Central Region'),('SG','East Region'),('SG','North Region'),('SG','West Region');

-- Seed cities for Indian states (top metros + tier-2)
INSERT INTO public.cities (state_id,name)
SELECT s.id, c.name FROM public.states s
JOIN (VALUES
  ('Andhra Pradesh','Visakhapatnam'),('Andhra Pradesh','Vijayawada'),('Andhra Pradesh','Guntur'),('Andhra Pradesh','Tirupati'),('Andhra Pradesh','Nellore'),('Andhra Pradesh','Kakinada'),('Andhra Pradesh','Rajahmundry'),('Andhra Pradesh','West Godavari'),('Andhra Pradesh','East Godavari'),('Andhra Pradesh','Kurnool'),
  ('Telangana','Hyderabad'),('Telangana','Warangal'),('Telangana','Karimnagar'),('Telangana','Nizamabad'),('Telangana','Khammam'),
  ('Karnataka','Bengaluru'),('Karnataka','Mysuru'),('Karnataka','Mangaluru'),('Karnataka','Hubballi'),('Karnataka','Belagavi'),
  ('Tamil Nadu','Chennai'),('Tamil Nadu','Coimbatore'),('Tamil Nadu','Madurai'),('Tamil Nadu','Tiruchirappalli'),('Tamil Nadu','Salem'),('Tamil Nadu','Tirunelveli'),
  ('Kerala','Thiruvananthapuram'),('Kerala','Kochi'),('Kerala','Kozhikode'),('Kerala','Thrissur'),('Kerala','Kollam'),
  ('Maharashtra','Mumbai'),('Maharashtra','Pune'),('Maharashtra','Nagpur'),('Maharashtra','Nashik'),('Maharashtra','Aurangabad'),('Maharashtra','Thane'),
  ('Delhi','New Delhi'),('Delhi','North Delhi'),('Delhi','South Delhi'),('Delhi','East Delhi'),('Delhi','West Delhi'),
  ('Gujarat','Ahmedabad'),('Gujarat','Surat'),('Gujarat','Vadodara'),('Gujarat','Rajkot'),
  ('West Bengal','Kolkata'),('West Bengal','Howrah'),('West Bengal','Siliguri'),('West Bengal','Durgapur'),
  ('Uttar Pradesh','Lucknow'),('Uttar Pradesh','Kanpur'),('Uttar Pradesh','Varanasi'),('Uttar Pradesh','Agra'),('Uttar Pradesh','Noida'),('Uttar Pradesh','Ghaziabad'),
  ('Rajasthan','Jaipur'),('Rajasthan','Jodhpur'),('Rajasthan','Udaipur'),('Rajasthan','Kota'),
  ('Punjab','Ludhiana'),('Punjab','Amritsar'),('Punjab','Jalandhar'),('Punjab','Chandigarh'),
  ('Haryana','Gurugram'),('Haryana','Faridabad'),('Haryana','Panipat'),('Haryana','Hisar'),
  ('Madhya Pradesh','Bhopal'),('Madhya Pradesh','Indore'),('Madhya Pradesh','Jabalpur'),('Madhya Pradesh','Gwalior'),
  ('Bihar','Patna'),('Bihar','Gaya'),('Bihar','Bhagalpur'),
  ('Odisha','Bhubaneswar'),('Odisha','Cuttack'),('Odisha','Rourkela'),
  ('Assam','Guwahati'),('Assam','Dibrugarh'),('Assam','Silchar'),
  ('Jharkhand','Ranchi'),('Jharkhand','Jamshedpur'),('Jharkhand','Dhanbad'),
  ('Chhattisgarh','Raipur'),('Chhattisgarh','Bhilai'),('Chhattisgarh','Bilaspur'),
  ('Uttarakhand','Dehradun'),('Uttarakhand','Haridwar'),('Uttarakhand','Nainital'),
  ('Goa','Panaji'),('Goa','Margao'),('Goa','Vasco da Gama'),
  ('Jammu and Kashmir','Srinagar'),('Jammu and Kashmir','Jammu'),
  ('Himachal Pradesh','Shimla'),('Himachal Pradesh','Manali'),('Himachal Pradesh','Dharamshala'),
  ('Puducherry','Puducherry'),
  ('Chandigarh','Chandigarh')
) AS c(state_name, name) ON s.name = c.state_name AND s.country_code = 'IN';

-- NRI cities
INSERT INTO public.cities (state_id,name)
SELECT s.id, c.name FROM public.states s
JOIN (VALUES
  ('California','San Francisco'),('California','Los Angeles'),('California','San Jose'),('California','San Diego'),('California','Sacramento'),
  ('New York','New York City'),('New York','Buffalo'),('New York','Rochester'),
  ('Texas','Houston'),('Texas','Dallas'),('Texas','Austin'),('Texas','San Antonio'),
  ('New Jersey','Jersey City'),('New Jersey','Newark'),('New Jersey','Edison'),
  ('Illinois','Chicago'),('Illinois','Naperville'),
  ('Washington','Seattle'),('Washington','Redmond'),('Washington','Bellevue'),
  ('Massachusetts','Boston'),('Massachusetts','Cambridge'),
  ('Georgia','Atlanta'),
  ('Virginia','Richmond'),('Virginia','Arlington'),
  ('Florida','Miami'),('Florida','Orlando'),('Florida','Tampa'),
  ('England','London'),('England','Manchester'),('England','Birmingham'),('England','Leeds'),('England','Liverpool'),
  ('Scotland','Edinburgh'),('Scotland','Glasgow'),
  ('Wales','Cardiff'),
  ('Northern Ireland','Belfast'),
  ('Ontario','Toronto'),('Ontario','Ottawa'),('Ontario','Mississauga'),('Ontario','Brampton'),
  ('British Columbia','Vancouver'),('British Columbia','Surrey'),('British Columbia','Victoria'),
  ('Alberta','Calgary'),('Alberta','Edmonton'),
  ('Quebec','Montreal'),('Quebec','Quebec City'),
  ('Manitoba','Winnipeg'),
  ('New South Wales','Sydney'),('New South Wales','Newcastle'),
  ('Victoria','Melbourne'),('Victoria','Geelong'),
  ('Queensland','Brisbane'),('Queensland','Gold Coast'),
  ('Western Australia','Perth'),
  ('South Australia','Adelaide'),
  ('Dubai','Dubai'),
  ('Abu Dhabi','Abu Dhabi'),('Abu Dhabi','Al Ain'),
  ('Sharjah','Sharjah'),
  ('Ajman','Ajman'),
  ('Central Region','Singapore Central'),
  ('East Region','Bedok'),('East Region','Tampines'),
  ('North Region','Woodlands'),('North Region','Yishun'),
  ('West Region','Jurong'),('West Region','Bukit Batok')
) AS c(state_name,name) ON s.name = c.state_name AND s.country_code != 'IN';

-- Seed nakshatras (27)
INSERT INTO public.nakshatras (name, sort_order) VALUES
('Ashwini',1),('Bharani',2),('Krittika',3),('Rohini',4),('Mrigashira',5),('Ardra',6),
('Punarvasu',7),('Pushya',8),('Ashlesha',9),('Magha',10),('Purva Phalguni',11),('Uttara Phalguni',12),
('Hasta',13),('Chitra',14),('Swati',15),('Vishakha',16),('Anuradha',17),('Jyeshtha',18),
('Mula',19),('Purva Ashadha',20),('Uttara Ashadha',21),('Shravana',22),('Dhanishta',23),('Shatabhisha',24),
('Purva Bhadrapada',25),('Uttara Bhadrapada',26),('Revati',27);

-- Seed raasis (12)
INSERT INTO public.raasis (name, sort_order) VALUES
('Mesha (Aries)',1),('Vrishabha (Taurus)',2),('Mithuna (Gemini)',3),('Karka (Cancer)',4),
('Simha (Leo)',5),('Kanya (Virgo)',6),('Tula (Libra)',7),('Vrischika (Scorpio)',8),
('Dhanu (Sagittarius)',9),('Makara (Capricorn)',10),('Kumbha (Aquarius)',11),('Meena (Pisces)',12);