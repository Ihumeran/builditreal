CREATE TABLE public.problems (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  title text NOT NULL,
  summary text NOT NULL,
  region text NOT NULL DEFAULT 'Global',
  difficulty text NOT NULL DEFAULT 'Intermediate',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX problems_category_idx ON public.problems (category);
GRANT SELECT ON public.problems TO anon, authenticated;
GRANT ALL ON public.problems TO service_role;
ALTER TABLE public.problems ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone reads problems" ON public.problems FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.hackathons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  organizer text NOT NULL,
  url text NOT NULL,
  starts_on date,
  ends_on date NOT NULL,
  format text NOT NULL DEFAULT 'Online',
  prize text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hackathons_ends_on_idx ON public.hackathons (ends_on);
GRANT SELECT ON public.hackathons TO anon, authenticated;
GRANT ALL ON public.hackathons TO service_role;
ALTER TABLE public.hackathons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone reads hackathons" ON public.hackathons FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.problems (category, title, summary, region, difficulty) VALUES
('Water','Safe drinking water in rural schools','Millions of students lack clean water at school, driving illness and absenteeism.','Sub-Saharan Africa, South Asia','Beginner'),
('Water','Groundwater depletion for farming','Aquifers are being pumped faster than they recharge, threatening food supply.','India, US Midwest, Middle East','Advanced'),
('Water','Low-cost water quality testing','Communities can''t easily test for arsenic, fluoride or bacteria.','Global','Intermediate'),
('Water','Leaky urban water networks','Many cities lose 30%+ of treated water to leaks before it reaches homes.','Global cities','Intermediate'),
('Climate','Urban heat islands','Dense cities trap heat, raising deaths during heatwaves.','Global cities','Intermediate'),
('Climate','Flood early warning for small towns','Flash floods hit communities with little warning or sensor coverage.','South Asia, Latin America','Advanced'),
('Climate','Household carbon awareness','People don''t know which daily choices drive their emissions.','Global','Beginner'),
('Climate','Wildfire detection in remote forests','Fires spread before being spotted in areas without monitoring.','Australia, US West, Mediterranean','Advanced'),
('Health','Early screening where clinics are far','Rural patients are diagnosed late for diabetes, TB and eye disease.','Rural regions worldwide','Advanced'),
('Health','Medicine stock-outs at local clinics','Clinics run out of essential drugs because stock isn''t tracked.','Sub-Saharan Africa','Intermediate'),
('Health','Mental health support for students','Students face rising anxiety with few affordable support options.','Global','Intermediate'),
('Health','Air pollution exposure tracking','People can''t see how much polluted air they breathe day to day.','South Asia, East Asia','Intermediate'),
('Health','Maternal health in low-resource areas','Preventable complications still cause hundreds of thousands of deaths a year.','Global South','Advanced'),
('Education','Learning without reliable internet','Students in offline areas can''t access digital learning.','Global','Intermediate'),
('Education','Foundational literacy gaps','Many 10-year-olds in low-income countries can''t read a simple story.','Global South','Beginner'),
('Education','STEM labs for under-funded schools','Schools lack equipment for hands-on science.','Global','Intermediate'),
('Education','Language barriers in classrooms','Students taught in a language they don''t speak at home fall behind.','Global','Intermediate'),
('Energy','Off-grid power for night study','Homes without electricity rely on kerosene lamps after dark.','Sub-Saharan Africa, South Asia','Beginner'),
('Energy','Clean cooking fuels','Smoke from wood and charcoal stoves harms health indoors.','Global South','Intermediate'),
('Energy','Home energy waste','Households waste energy without knowing where it goes.','Global','Beginner'),
('Energy','Battery recycling and second life','Used batteries end up in landfills instead of being reused.','Global','Advanced'),
('Food','Post-harvest crop loss','Small farms lose a large share of harvests to spoilage and pests.','Africa, South Asia','Intermediate'),
('Food','Food waste in homes and restaurants','A third of food produced is lost or wasted.','Global','Beginner'),
('Food','Soil health for smallholders','Farmers can''t afford soil tests to choose the right inputs.','Global South','Intermediate'),
('Food','Crop disease detection','Diseases spread before farmers can identify them.','Global','Intermediate'),
('Mobility','Accessible transit for wheelchair users','Routes, stations and vehicles are often unusable for disabled riders.','Global cities','Intermediate'),
('Mobility','Road safety for pedestrians','Over a million people die in road crashes yearly, many walking.','Global','Intermediate'),
('Mobility','Last-mile transport in rural areas','Villages lack affordable links to markets, schools and clinics.','Global South','Intermediate'),
('Waste','Plastic waste in rivers and oceans','Plastic leaks from cities into waterways and the sea.','Global','Intermediate'),
('Waste','E-waste collection','Old electronics are dumped or burned, releasing toxins.','Global','Intermediate'),
('Waste','Textile waste from fast fashion','Clothes are discarded quickly and rarely recycled.','Global','Beginner'),
('Inclusion','Tools for visually impaired people','Navigation, reading and shopping remain hard without sight.','Global','Intermediate'),
('Inclusion','Sign language communication gaps','Deaf people struggle to communicate in hospitals and offices.','Global','Advanced'),
('Inclusion','Digital skills for older adults','Seniors are left out as services move online.','Global','Beginner'),
('Economy','Financial access for informal workers','Street vendors and gig workers lack savings, credit and records.','Global South','Intermediate'),
('Economy','Youth unemployment and skills matching','Young people can''t find work matching their skills.','Global','Intermediate'),
('Economy','Fair prices for small farmers','Middlemen capture most of the value of crops.','Global South','Intermediate'),
('Safety','Disaster response coordination','Aid groups struggle to share information after disasters.','Global','Advanced'),
('Safety','Misinformation during crises','False information spreads faster than verified updates.','Global','Intermediate'),
('Safety','Women''s safety on the commute','Many women feel unsafe on streets and public transport.','Global','Intermediate'),
('Biodiversity','Pollinator decline','Bee and insect populations are falling, threatening crops.','Global','Intermediate'),
('Biodiversity','Illegal fishing and logging monitoring','Protected areas lack eyes on the ground.','Global','Advanced'),
('Housing','Affordable, resilient housing','Informal settlements face heat, floods and unsafe structures.','Global South','Advanced'),
('Housing','Homelessness support services','People without homes can''t find beds, meals or help in time.','Global cities','Intermediate');

INSERT INTO public.hackathons (name, organizer, url, starts_on, ends_on, format, prize, tags) VALUES
('Dark Factory Hackathon','Starfield Labs','https://starfieldlabs.ai/ai-hackathons/dark-factory-hackathon','2026-12-14','2026-12-21','Online','Free to join',ARRAY['AI agents','Open models']),
('Agent Stack 48 AI Agents Hackathon','lablab','https://lablab.build/ai-hackathons/agent-stack-48-ai-agents-hackathon/live','2026-12-11','2026-12-13','Online','',ARRAY['AI agents','MCP']),
('Edvinci AI Hackathon 2026','Edvinci','https://www.edvinci.com/hackathons/edvinci-ai-hackathon-2026','2026-12-11','2026-12-13','Online','₹58,000',ARRAY['AI','Students']),
('SyntaxHacks 2026','SyntaxHacks','https://www.syntaxhacks.org/','2026-12-14','2027-01-17','Online','Scholarships & perks',ARRAY['Students','Beginner friendly']),
('SourceHacks V1','SourceHacks','https://sourcehacksv1.devpost.com/','2026-12-11','2026-12-12','Online','$250',ARRAY['Students','Social good']),
('Model Citizens','Build54 × Adaption','https://build54.com/builds/model-citizens','2026-12-11','2026-12-13','Online','$800 API credits',ARRAY['AI','Climate','Health','Africa']),
('GenHacks','Shail & Sharaf','https://genhacks-open.devpost.com/','2026-11-01','2026-12-26','Online','CAD 1,050',ARRAY['Students','Health','Robotics']),
('IETE Sprint of Code – December','IETE SF, BIT Sindri','https://craftora.tech/sprints/iete-sprint-of-code-isoc-december-edition/','2026-12-01','2026-12-15','In person','20,000 USDC',ARRAY['Open source']);