import { useT } from "../hooks/useT";
export default function About() {
  const t = useT();
  return <main className="content-page"><div className="page-intro"><p className="eyebrow">{t("about.eyebrow")}</p><h1>{t("about.title")}</h1><p>{t("about.intro")}</p></div>
    <section className="prose-panel"><h2>{t("about.privacyH")}</h2><p>{t("about.privacyP")}</p><h2>{t("about.syncH")}</h2><p>{t("about.syncP")}</p><h2>{t("about.legalH")}</h2><p>{t("about.legalP")}</p>
      <h2>{t("about.recH")}</h2><p>{t("about.recP")}</p><h2>{t("about.attrH")}</h2><p>{t("about.attrP")}</p><h2>{t("about.contactH")}</h2><p>{t("about.contactP")}</p></section></main>;
}
