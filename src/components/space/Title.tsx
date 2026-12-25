/** Words Thmanyah draws long, stretched once each with its own kashida. */
const LONG: Record<string, string> = {
  الحضريتي: "الحضـــريتي",
  الانطلاق: "الانطـــلاق",
  الخبرات: "الخبـــرات",
  المشاريع: "المشـــاريع",
  إشارة: "إشـــارة",
  ارتواء: "ارتـــواء",
  الثقافي: "الثقـــافي",
  تهاني: "تهـــاني",
  وصل: "وصـــل",
};

/** A heading in the display face. Screen readers get the plain word. */
export function Title({
  as: Tag,
  id,
  children,
}: {
  as: "h1" | "h2" | "h3";
  id?: string;
  children: string;
}) {
  const drawn = children
    .split(" ")
    .map((word) => LONG[word] ?? word)
    .join(" ");
  return (
    <Tag id={id} aria-label={drawn === children ? undefined : children}>
      {drawn}
    </Tag>
  );
}
