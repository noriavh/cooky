"""Écrit le SQL qui remplit la base locale avec la copie des données communes (avant la migration « foyer unique »).

Les adresses et mots de passe créés ici n'existent que dans la base locale.
"""
import json
import pathlib
import sys

LOCAL_PASSWORD = "cooky-local"
MEMBERS = {"Benoit Valkenberg": "benoit@cooky.local", "Anne Laure": "anne-laure@cooky.local"}
TABLES = [
    "aisles", "units", "origins", "families", "family_members", "user_roles", "shopping_products", "product_seasons",
    "recipes", "ingredients", "steps", "tags", "recipe_tags", "recipe_lists", "recipe_list_items", "essential_products",
    "shopping_list_items", "user_aisle_orders", "meal_plans", "typical_week_meals",
]

data = pathlib.Path(sys.argv[1])
rows = {name: json.loads((data / f"{name}.json").read_text()) for name in TABLES + ["profiles_min"]}

print("BEGIN;")
print(f"TRUNCATE {', '.join('public.' + table for table in TABLES)}, public.profiles CASCADE;")
print("DELETE FROM auth.users;")
for number, profile in enumerate(rows["profiles_min"]):
    email = MEMBERS.get(profile["username"], f"autre-{number}@cooky.local")
    name = profile["username"] if profile["username"] in MEMBERS else f"Autre {number}"
    user = profile["id"]
    print(f"""
INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data,
  raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
VALUES ('00000000-0000-0000-0000-000000000000', '{user}', 'authenticated', 'authenticated', '{email}',
  extensions.crypt('{LOCAL_PASSWORD}', extensions.gen_salt('bf')), now(), '{{"provider":"email","providers":["email"]}}',
  '{{"username":"{name}"}}', now(), now(), '', '', '', '');
INSERT INTO auth.identities (id, user_id, provider_id, provider, identity_data, created_at, updated_at, last_sign_in_at)
VALUES (gen_random_uuid(), '{user}', '{user}', 'email', '{{"sub":"{user}","email":"{email}"}}', now(), now(), now());
INSERT INTO public.profiles (id, username) VALUES ('{user}', '{name}') ON CONFLICT (id) DO UPDATE SET username = excluded.username;""")

print("SET LOCAL session_replication_role = replica;")
for table in TABLES:
    print(f"INSERT INTO public.{table} SELECT * FROM jsonb_populate_recordset(NULL::public.{table}, $cooky${json.dumps(rows[table], ensure_ascii=False)}$cooky$);")
print("COMMIT;")
