BEGIN;

-- Running upgrade b6c784624213, 20261106_job_regions -> e1a7c3b92f10

CREATE TABLE employer_subscriptions (
    id UUID NOT NULL, 
    email_domain VARCHAR(255) NOT NULL, 
    plan_id VARCHAR(20) NOT NULL, 
    status VARCHAR(20) NOT NULL, 
    paystack_subscription_code VARCHAR(100), 
    paystack_email_token VARCHAR(100), 
    current_period_end TIMESTAMP WITH TIME ZONE, 
    featured_used INTEGER DEFAULT '0' NOT NULL, 
    bumps_used INTEGER DEFAULT '0' NOT NULL, 
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
    PRIMARY KEY (id), 
    UNIQUE (email_domain), 
    UNIQUE (paystack_subscription_code)
);

CREATE TABLE processed_payments (
    reference VARCHAR(120) NOT NULL, 
    kind VARCHAR(30) NOT NULL, 
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
    PRIMARY KEY (reference)
);

UPDATE alembic_version SET version_num='e1a7c3b92f10' WHERE alembic_version.version_num = '20261106_job_regions';

-- Running upgrade e1a7c3b92f10 -> f2b8d4a60c31

CREATE TABLE company_profiles (
    id UUID NOT NULL, 
    company_id UUID NOT NULL, 
    tagline VARCHAR(160), 
    about TEXT, 
    website_url VARCHAR(500), 
    careers_url VARCHAR(500), 
    headquarters VARCHAR(120), 
    company_size VARCHAR(20), 
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
    PRIMARY KEY (id), 
    FOREIGN KEY(company_id) REFERENCES companies (id) ON DELETE CASCADE, 
    UNIQUE (company_id)
);

UPDATE alembic_version SET version_num='f2b8d4a60c31' WHERE alembic_version.version_num = 'e1a7c3b92f10';

-- Running upgrade f2b8d4a60c31 -> 20261118_job_regions_v2

DROP INDEX IF EXISTS ix_jobs_visa_sponsorship;

DROP INDEX IF EXISTS ix_jobs_open_to_africa;

ALTER TABLE jobs DROP COLUMN IF EXISTS visa_sponsorship, DROP COLUMN IF EXISTS open_to_africa;

ALTER TABLE jobs ADD COLUMN open_to_africa boolean GENERATED ALWAYS AS ((lower(coalesce(location, '')) ~ '\m(africa|african|algeria|angola|benin|botswana|burkina faso|burundi|cameroon|cape verde|congo|c.te d.ivoire|djibouti|egypt|eswatini|ethiopia|gabon|gambia|ghana|ivory coast|kenya|lesotho|liberia|libya|madagascar|malawi|mali|mauritania|mauritius|morocco|mozambique|namibia|nigeria|rwanda|senegal|sierra leone|somalia|south sudan|sudan|tanzania|togo|tunisia|uganda|zambia|zimbabwe|nairobi|mombasa|kisumu|lagos|abuja|port harcourt|ibadan|accra|kumasi|kigali|kampala|entebbe|cairo|casablanca|rabat|johannesburg|cape town|durban|pretoria|sandton|stellenbosch|dar es salaam|arusha|addis ababa|tunis|dakar|abidjan|lusaka|harare|gaborone|windhoek|maputo|luanda|kinshasa|douala|antananarivo|port louis|khartoum)\M') OR ((lower(coalesce(remote_type, '')) = 'remote' OR lower(coalesce(location, '')) ~ '\mremote\M') AND lower(coalesce(description, '')) ~ '(\m(open to|hiring (in|from)|candidates? (from|in|based in|located in|across)|applicants? (from|in|based in)|residents of|eligible to work in)\M[^.]{0,40}\m(africa|african|algeria|angola|benin|botswana|burkina faso|burundi|cameroon|cape verde|congo|c.te d.ivoire|djibouti|egypt|eswatini|ethiopia|gabon|gambia|ghana|ivory coast|kenya|lesotho|liberia|libya|madagascar|malawi|mali|mauritania|mauritius|morocco|mozambique|namibia|nigeria|rwanda|senegal|sierra leone|somalia|south sudan|sudan|tanzania|togo|tunisia|uganda|zambia|zimbabwe|nairobi|mombasa|kisumu|lagos|abuja|port harcourt|ibadan|accra|kumasi|kigali|kampala|entebbe|cairo|casablanca|rabat|johannesburg|cape town|durban|pretoria|sandton|stellenbosch|dar es salaam|arusha|addis ababa|tunis|dakar|abidjan|lusaka|harare|gaborone|windhoek|maputo|luanda|kinshasa|douala|antananarivo|port louis|khartoum)\M|\mafrica(n)?[ -]based\M|\mafrica(n)? time ?zones?\M)') OR ((lower(coalesce(remote_type, '')) = 'remote' OR lower(coalesce(location, '')) ~ '\mremote\M') AND NOT (lower(coalesce(location, '')) ~ '(\m(united states|united kingdom|u\.?s\.?a?|u\.?k\.?|eu|canada|europe|european union|north america|latam|latin america|apac|australia|india)\M\.?[ -]*(only|based|residents?|citizens?)\M|\m(must|should|need to|needs to|required to)\M[^.]{0,30}\m(located|based|reside|residing|live|living)\M[^.]{0,15}\m(in|within)\M( the)? \m(united states|united kingdom|u\.?s\.?a?|u\.?k\.?|eu|canada|europe|european union|north america|latam|latin america|apac|australia|india)\M|\m(authori[sz]ed|eligible|permitted|legally entitled)\M to work[^.]{0,15}\m(in|within)\M( the)? \m(united states|united kingdom|u\.?s\.?a?|u\.?k\.?|eu|canada|europe|european union|north america|latam|latin america|apac|australia|india)\M|\manywhere (in|within)( the)? \m(united states|united kingdom|u\.?s\.?a?|u\.?k\.?|eu|canada|europe|european union|north america|latam|latin america|apac|australia|india)\M|\manywhere (in|within) (the|your|that) (country|state|province|region|continent)\M)' OR lower(coalesce(description, '')) ~ '(\m(united states|united kingdom|u\.?s\.?a?|u\.?k\.?|eu|canada|europe|european union|north america|latam|latin america|apac|australia|india)\M\.?[ -]*(only|based|residents?|citizens?)\M|\m(must|should|need to|needs to|required to)\M[^.]{0,30}\m(located|based|reside|residing|live|living)\M[^.]{0,15}\m(in|within)\M( the)? \m(united states|united kingdom|u\.?s\.?a?|u\.?k\.?|eu|canada|europe|european union|north america|latam|latin america|apac|australia|india)\M|\m(authori[sz]ed|eligible|permitted|legally entitled)\M to work[^.]{0,15}\m(in|within)\M( the)? \m(united states|united kingdom|u\.?s\.?a?|u\.?k\.?|eu|canada|europe|european union|north america|latam|latin america|apac|australia|india)\M|\manywhere (in|within)( the)? \m(united states|united kingdom|u\.?s\.?a?|u\.?k\.?|eu|canada|europe|european union|north america|latam|latin america|apac|australia|india)\M|\manywhere (in|within) (the|your|that) (country|state|province|region|continent)\M)' OR lower(coalesce(location, '')) ~ '(\mremote\M[^a-z]{0,6}\m(united states|united kingdom|u\.?s\.?a?|u\.?k\.?|eu|canada|europe|european union|north america|latam|latin america|apac|australia|india)\M|\m(united states|united kingdom|u\.?s\.?a?|u\.?k\.?|eu|canada|europe|european union|north america|latam|latin america|apac|australia|india)\M[^a-z]{0,6}\mremote\M)') AND (lower(coalesce(location, '')) ~ '\m(worldwide|world.?wide|anywhere|global|globally)\M' OR lower(coalesce(description, '')) ~ '(\mwork(ing)? (remotely )?from anywhere\M|\manywhere in the world\M|\m(hire|hiring|candidates?|applicants?|team members|talent|employees)\M[^.]{0,60}\m(worldwide|globally|around the (world|globe))\M|\mremote[^.]{0,20}\m(worldwide|globally)\M)'))) STORED, ADD COLUMN visa_sponsorship boolean GENERATED ALWAYS AS (((lower(coalesce(description, '')) ~ '(\m(visa|work permit|work visa|employment visa|immigration) sponsorship|\msponsor(s|ing)?\M[^.]{0,15}\m(work |employment )?(visas?|work permits?)\M|\mh.?1.?b\M[^.]{0,15}\msponsor|\m(offer|offers|offering|provide|provides|providing|including)\M[^.]{0,20}\m(visa|immigration|work permit) (support|assistance|sponsorship))') AND NOT (lower(coalesce(description, '')) ~ '(\m(no|not|never|unable to|cannot|can.t|won.t|without|doesn.t|does not|do not|don.t|will not|not able to|isn.t|aren.t)\M[^.]{0,30}(visa|sponsor|work permit)|(visa|work permit|sponsorship)[^.]{0,30}\m(not|unavailable|isn.t|cannot|can.t|unable|ineligible)\M)')) OR ((lower(coalesce(description, '')) ~ '(\mrelocation (assistance|support|package|allowance|bonus|benefits?|stipend|expenses|budget)\M|\m(offer|offers|offering|provide|provides|providing)\M[^.]{0,15}\mrelocation\M|\mrelocation (is )?(available|offered|provided|supported)\M)') AND NOT (lower(coalesce(description, '')) ~ '(\m(no|not|never|without|unable to|cannot|can.t|won.t|doesn.t|does not|do not|don.t|will not)\M[^.]{0,30}\mrelocat|\mrelocat[a-z]*[^.]{0,30}\m(not|unavailable|isn.t|cannot|can.t|unable)\M)'))) STORED;

CREATE INDEX ix_jobs_open_to_africa ON jobs (id) WHERE open_to_africa;

CREATE INDEX ix_jobs_visa_sponsorship ON jobs (id) WHERE visa_sponsorship;

UPDATE alembic_version SET version_num='20261118_job_regions_v2' WHERE alembic_version.version_num = 'f2b8d4a60c31';

COMMIT;

