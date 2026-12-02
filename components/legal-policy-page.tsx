import Link from "next/link";

export type PolicyBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "subheading"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "contact-list"; items: { label: string; value: string; href?: string }[] };

export type PolicySection = {
  title: string;
  blocks: PolicyBlock[];
};

export function LegalPolicyPage({
  title,
  updatedAt,
  introduction,
  sections,
}: {
  title: string;
  updatedAt: string;
  introduction: string[];
  sections: PolicySection[];
}) {
  return (
    <div className="legal-page">
      <header className="legal-topbar page-width">
        <Link className="legal-wordmark" href="/" aria-label="PULSO®, página inicial">
          PULSO<sup>®</sup>
        </Link>
        <Link className="legal-back-link" href="/">← VOLTAR À LOJA</Link>
      </header>

      <main>
        <header className="legal-hero">
          <div className="legal-content">
            <p className="eyebrow">INFORMAÇÕES PULSO®</p>
            <h1>{title}</h1>
            <p className="legal-updated">Última atualização: {updatedAt}</p>
          </div>
        </header>

        <article className="legal-content legal-document">
          <div className="legal-intro">
            {introduction.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>
          {sections.map((section) => (
            <section className="legal-section" key={section.title}>
              <h2>{section.title}</h2>
              {section.blocks.map((block, blockIndex) => {
                const key = `${section.title}-${blockIndex}`;
                if (block.kind === "paragraph") return <p key={key}>{block.text}</p>;
                if (block.kind === "subheading") return <h3 key={key}>{block.text}</h3>;
                if (block.kind === "list") {
                  return <ul key={key}>{block.items.map((item) => <li key={item}>{item}</li>)}</ul>;
                }
                return (
                  <ul className="legal-contact-list" key={key}>
                    {block.items.map((item) => (
                      <li key={item.label}>
                        <strong>{item.label}:</strong>{" "}
                        {item.href ? <a href={item.href} target="_blank" rel="noopener noreferrer">{item.value}</a> : item.value}
                      </li>
                    ))}
                  </ul>
                );
              })}
            </section>
          ))}

          <p className="legal-signoff">PULSO® — VISTA O SEU RITMO.</p>
          <aside className="legal-help">
            <div>
              <p className="eyebrow">PRECISA DE AJUDA?</p>
              <p>Fale com a equipe PULSO pelo WhatsApp.</p>
            </div>
            <a href="https://wa.me/5512997537258" target="_blank" rel="noopener noreferrer">FALAR PELO WHATSAPP ↗</a>
          </aside>
        </article>
      </main>

      <footer className="legal-footer page-width">
        <Link className="legal-wordmark" href="/">PULSO<sup>®</sup></Link>
        <nav aria-label="Políticas da loja">
          <Link href="/privacidade">Privacidade</Link>
          <Link href="/trocas-e-devolucoes">Trocas e devoluções</Link>
        </nav>
        <Link href="/">VOLTAR À LOJA ↑</Link>
      </footer>
    </div>
  );
}
