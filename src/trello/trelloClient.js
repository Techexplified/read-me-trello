export async function getReadme(t) {
  const data = await t.get("board", "shared", "readme");

  return data || "";
}

export async function saveReadme(t, content) {
  await t.set("board", "shared", "readme", content);
}
