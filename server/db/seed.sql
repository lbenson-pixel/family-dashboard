USE family_dashboard;

INSERT INTO family_members (name, color) VALUES
  ('Alex', '#4F8EF7'),
  ('Sam', '#F7844F');

INSERT INTO chores (title, assigned_to, due_date) VALUES
  ('Take out trash', 1, CURDATE()),
  ('Wash dishes', 2, CURDATE());

INSERT INTO shopping_items (name, quantity) VALUES
  ('Milk', '2'),
  ('Bread', '1');