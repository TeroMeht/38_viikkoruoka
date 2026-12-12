//Shared utility functions for text manipulation before sending to the database. These are used in db/index.js and db/recipes.js.

function capitalize(s) {
  const t = (s || '').trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}
module.exports = { capitalize };