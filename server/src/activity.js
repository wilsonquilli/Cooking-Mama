// Records family edits, so everyone can see "Brenda added Peanut Butter to Grocery List".
// Personal lists have no familyId and nobody to tell.
export async function logActivity(db, me, familyId, area, entries) {
  if (!familyId || !entries.length) return;
  await db.query(
    `insert into activity (family_id, actor_id, actor_name, area, item_id, message)
     select $1, $2, $3, $4, item_id, message
     from unnest($5::uuid[], $6::text[]) as entry (item_id, message)`,
    [familyId, me.id, me.name, area, entries.map((e) => e.itemId ?? null), entries.map((e) => e.message)],
  );
}

// SQL for the newest edit to a row, limited to the families matched by `inFamily`.
export const lastEdit = (itemId, inFamily) => `(
  select json_build_object('text', actor_name || ' ' || message, 'at', created_at)
  from activity where item_id = ${itemId} and family_id ${inFamily} order by id desc limit 1
)`;
