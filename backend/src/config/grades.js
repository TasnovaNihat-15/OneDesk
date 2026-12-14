// Grade scale used for every result entered by the Super Admin.
// Same letters and points as the seed data. grade_point is always derived here, never trusted from the client.
export const GRADE_POINTS = {
  'A+': 4.0, 'A': 3.75, 'A-': 3.5,
  'B+': 3.25, 'B': 3.0, 'B-': 2.75,
  'C+': 2.5, 'C': 2.25, 'D': 2.0, 'F': 0,
};
export const isGrade = (g) => Object.hasOwn(GRADE_POINTS, g);
