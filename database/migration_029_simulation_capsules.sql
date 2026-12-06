CREATE TABLE IF NOT EXISTS simulation_capsules (
  capsule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug VARCHAR(140) NOT NULL UNIQUE,
  title VARCHAR(220) NOT NULL,
  program VARCHAR(32) NOT NULL CHECK (program IN ('EMT','Paramedic','Nursing')),
  module VARCHAR(140) NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
  status VARCHAR(24) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','verified','published','archived')),
  vignette JSONB NOT NULL DEFAULT '{}'::jsonb,
  actions JSONB NOT NULL DEFAULT '[]'::jsonb,
  rubric JSONB NOT NULL DEFAULT '[]'::jsonb,
  sources JSONB NOT NULL DEFAULT '[]'::jsonb,
  verification JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES users(user_id) ON DELETE SET NULL,
  verified_by UUID REFERENCES users(user_id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS simulation_capsule_sessions (
  session_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  capsule_id UUID NOT NULL REFERENCES simulation_capsules(capsule_id) ON DELETE RESTRICT,
  student_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  program VARCHAR(32) NOT NULL,
  transcript JSONB NOT NULL DEFAULT '[]'::jsonb,
  action_log JSONB NOT NULL DEFAULT '[]'::jsonb,
  score_report JSONB,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_capsules_student_catalog ON simulation_capsules(program, status, module);
CREATE INDEX IF NOT EXISTS idx_capsule_sessions_student ON simulation_capsule_sessions(student_id, started_at DESC);

INSERT INTO simulation_capsules (slug, title, program, module, status, vignette, actions, rubric, sources, verification, verified_at, published_at)
VALUES (
  'emt-motorcyclist-trauma-v1', 'Motorcyclist Trauma', 'EMT', 'Trauma', 'published',
  '{"setting":"Roadside following a motorcycle collision","patient":{"age":26,"sex":"male","appearance":"Anxious, pale, holding the left thigh"},"chief_complaint":"Severe left leg pain after collision","patient_opening":"Help me... please. My leg... I cannot feel my foot. It hurts so much.","facts":{"scene_safety":"Traffic remains active; PPE and scene control are required.","airway":"The patient is speaking in short sentences.","breathing":"Respiratory effort is increased but equal chest movement is observed.","circulation":"There is heavy bleeding from the left thigh.","neurology":"The patient is alert and answers appropriately."},"allowed_revelations":["scene_safety","airway","breathing","circulation","neurology"]}'::jsonb,
  '[{"id":"scene-safety","domain":"X","label":"Assess scene safety and use PPE","scope":["EMT","Paramedic","Nursing"]},{"id":"direct-pressure","domain":"X","label":"Apply direct pressure to the bleeding wound","scope":["EMT","Paramedic","Nursing"]},{"id":"tourniquet","domain":"X","label":"Apply a tourniquet for uncontrolled extremity bleeding","scope":["EMT","Paramedic","Nursing"]},{"id":"airway-check","domain":"A","label":"Assess airway patency","scope":["EMT","Paramedic","Nursing"]},{"id":"iv-access","domain":"C","label":"Establish IV access","scope":["Paramedic","Nursing"]}]'::jsonb,
  '[{"id":"scene-safety","criterion":"Scene safety is addressed before patient contact","weight":25,"critical":true,"action_ids":["scene-safety"],"source_ids":["ke-emt-safety"]},{"id":"hemorrhage-control","criterion":"Catastrophic haemorrhage is controlled","weight":40,"critical":true,"action_ids":["direct-pressure","tourniquet"],"source_ids":["ke-emt-trauma"]},{"id":"airway","criterion":"Airway is assessed during primary survey","weight":20,"critical":true,"action_ids":["airway-check"],"source_ids":["ke-emt-primary-survey"]},{"id":"communication","criterion":"Action choices remain within learner scope","weight":15,"critical":false,"action_ids":["scene-safety"],"source_ids":["ke-emt-safety"]}]'::jsonb,
  '[{"id":"ke-emt-safety","title":"Approved EMT scene-safety protocol","citation":"Local approved EMT protocol: scene safety and PPE."},{"id":"ke-emt-trauma","title":"Approved EMT trauma protocol","citation":"Local approved EMT protocol: catastrophic haemorrhage control."},{"id":"ke-emt-primary-survey","title":"Approved EMT primary survey protocol","citation":"Local approved EMT protocol: XABCDE primary assessment."}]'::jsonb,
  '{"status":"verified","rule_based":true,"findings":[],"review_note":"Initial verified demonstration capsule."}'::jsonb, now(), now()
) ON CONFLICT (slug) DO NOTHING;
