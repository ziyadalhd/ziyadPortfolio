import Image from "next/image";
import { journey, skillCategories } from "@/data/portfolio";
import { technologyLogos } from "@/data/technology-logos";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";

export function AboutJourney({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const s = dict.spec;
  const tools = [
    ...new Set(skillCategories.flatMap((category) => category.techs)),
  ].filter((tool) => technologyLogos[tool]);
  const organizations = [
    {
      entry: journey[0],
      logo: "makkah-municipality.svg",
      name:
        locale === "ar" ? "أمانة العاصمة المقدسة" : "Holy Makkah Municipality",
      style: "municipality",
    },
    {
      entry: journey[3],
      logo: "uqu.svg",
      name: locale === "ar" ? "جامعة أم القرى" : "Umm Al-Qura University",
      style: "university",
    },
  ];
  return (
    <section
      id="about"
      className="journey-section"
      aria-labelledby="journey-title"
    >
      <header className="journey-intro page-width">
        <h2 id="journey-title">{s.s1.intro}</h2>
        <p>{s.s1.body}</p>
      </header>
      <div className="journey-credentials page-width">
        <h3>{s.s2.heading}</h3>
        <ul className="journey-list">
          {organizations.map(({ entry, logo, name, style }) => (
            <li className="journey-entry" key={style}>
              <span className={`organization-logo ${style}`}>
                <Image src={`/brands/${logo}`} alt="" width={180} height={64} />
              </span>
              <div>
                <h4>{name}</h4>
                {/* Titles read "role - organization"; the name is above. */}
                <p>{entry.title[locale].split(" - ")[0]}</p>
                <bdi>{entry.period[locale]}</bdi>
                <p className="journey-detail">{entry.detail[locale]}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="journey-note">{journey[2].detail[locale]}</p>
      </div>
      <div className="journey-tools page-width">
        <h3>{s.s3.heading}</h3>
        <ul className="tool-list">
          {tools.map((tool) => (
            <li className="tool-logo" key={tool} title={tool}>
              <Image
                src={`/tech/${technologyLogos[tool]}`}
                alt=""
                width={28}
                height={28}
              />
              <bdi>{tool}</bdi>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
