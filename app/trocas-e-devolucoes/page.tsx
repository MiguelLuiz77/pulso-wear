import type { Metadata } from "next";
import { LegalPolicyPage, type PolicySection } from "@/components/legal-policy-page";

export const metadata: Metadata = {
  title: "Política de Trocas e Devoluções | PULSO®",
  description: "Consulte os prazos e procedimentos para trocas, devoluções e reembolsos na PULSO®.",
};

const sections: PolicySection[] = [
  {
    title: "1. DIREITO DE ARREPENDIMENTO — COMPRAS ONLINE",
    blocks: [
      { kind: "paragraph", text: "Conforme o artigo 49 do Código de Defesa do Consumidor, nas compras realizadas pela internet, o cliente poderá desistir da compra em até 7 (sete) dias corridos, contados a partir do recebimento do produto." },
      { kind: "paragraph", text: "Nesse caso:" },
      { kind: "list", items: [
        "O cliente deverá comunicar a desistência dentro do prazo legal;",
        "O produto deverá ser devolvido à PULSO;",
        "Os valores pagos serão restituídos integralmente, incluindo o frete da compra, quando aplicável;",
        "Os custos da devolução serão de responsabilidade da PULSO;",
        "O reembolso será realizado conforme o meio de pagamento utilizado, observados os procedimentos necessários.",
      ] },
      { kind: "paragraph", text: "O exercício do direito de arrependimento não poderá ser condicionado à justificativa do cliente." },
    ],
  },
  {
    title: "2. TROCA POR TAMANHO OU MODELO",
    blocks: [
      { kind: "paragraph", text: "Caso o cliente deseje trocar uma peça por motivo de tamanho, modelo ou preferência pessoal, a PULSO poderá oferecer a troca como uma condição comercial adicional." },
      { kind: "paragraph", text: "Para solicitar a troca, recomendamos que:" },
      { kind: "list", items: [
        "O produto esteja sem sinais de uso;",
        "A peça esteja em boas condições;",
        "As etiquetas originais estejam preservadas;",
        "Não existam danos causados pelo uso ou lavagem.",
      ] },
      { kind: "paragraph", text: "A solicitação deverá ser realizada pelo WhatsApp oficial da PULSO." },
      { kind: "paragraph", text: "A troca estará sujeita à disponibilidade de estoque." },
      { kind: "paragraph", text: "Custos de envio: nas trocas por preferência pessoal, sem defeito ou erro da loja, os custos de envio poderão ficar sob responsabilidade do cliente, desde que informados previamente e respeitados os direitos legais aplicáveis." },
    ],
  },
  {
    title: "3. PRODUTO COM DEFEITO",
    blocks: [
      { kind: "paragraph", text: "Se o produto apresentar defeito de fabricação, o cliente deverá entrar em contato com a PULSO para comunicar o ocorrido." },
      { kind: "paragraph", text: "A solicitação deverá conter:" },
      { kind: "list", items: ["Número do pedido ou comprovante de compra;", "Descrição do defeito identificado;", "Fotos ou vídeos que auxiliem na análise, quando possível."] },
      { kind: "paragraph", text: "Nos casos de vício ou defeito, serão respeitados os prazos e procedimentos previstos no Código de Defesa do Consumidor." },
      { kind: "paragraph", text: "Para produtos duráveis, o prazo legal para reclamar de vícios aparentes ou de fácil constatação é de 90 (noventa) dias, contados a partir do recebimento. Em caso de vício oculto, a contagem começa quando o defeito fica evidenciado." },
      { kind: "paragraph", text: "Quando aplicável, a PULSO terá o prazo legal de até 30 dias para sanar o vício. Caso isso não ocorra, o consumidor poderá exercer as alternativas previstas em lei, como substituição do produto, restituição do valor pago ou abatimento proporcional do preço." },
      { kind: "paragraph", text: "Os custos necessários à solução de problemas de responsabilidade da loja serão assumidos pela PULSO." },
    ],
  },
  {
    title: "4. PRODUTO DIFERENTE DO PEDIDO",
    blocks: [
      { kind: "paragraph", text: "Se o cliente receber um produto diferente do que foi comprado, deverá entrar em contato com a PULSO para informar o ocorrido." },
      { kind: "paragraph", text: "Após a confirmação, serão providenciadas as medidas necessárias para corrigir o pedido, sem custos adicionais ao cliente." },
    ],
  },
  {
    title: "5. CONDIÇÕES GERAIS",
    blocks: [
      { kind: "paragraph", text: "Para agilizar o atendimento:" },
      { kind: "list", items: [
        "Tenha em mãos o número do pedido ou comprovante de compra;",
        "Informe o motivo da solicitação;",
        "Aguarde as orientações da equipe antes de enviar qualquer produto;",
        "Não realize envios sem autorização ou instruções da PULSO.",
      ] },
      { kind: "paragraph", text: "A PULSO não poderá recusar direitos previstos na legislação sob a justificativa de que o produto foi adquirido em promoção ou liquidação." },
    ],
  },
  {
    title: "6. COMO SOLICITAR UMA TROCA OU DEVOLUÇÃO",
    blocks: [
      { kind: "paragraph", text: "O atendimento é realizado pelos canais oficiais:" },
      { kind: "contact-list", items: [
        { label: "WhatsApp", value: "(12) 99753-7258", href: "https://wa.me/5512997537258" },
        { label: "Instagram", value: "@pulso.ofc", href: "https://www.instagram.com/pulso.ofc/" },
        { label: "Site", value: "https://pulsowear.com.br", href: "https://pulsowear.com.br" },
      ] },
      { kind: "paragraph", text: "Nossa equipe fornecerá as orientações necessárias para dar andamento à solicitação." },
    ],
  },
  {
    title: "7. REEMBOLSO",
    blocks: [
      { kind: "paragraph", text: "Quando houver direito ao reembolso, a restituição será realizada conforme o meio de pagamento utilizado na compra." },
      { kind: "list", items: [
        "PIX: devolução para a conta indicada pelo titular da compra, após as verificações necessárias.",
        "Cartão de crédito: solicitação de estorno junto à operadora ou intermediador de pagamento, respeitando os procedimentos e prazos da instituição financeira.",
      ] },
      { kind: "paragraph", text: "O reembolso observará os direitos previstos na legislação, inclusive quanto à restituição dos valores pagos em caso de arrependimento." },
    ],
  },
  {
    title: "8. DISPOSIÇÕES FINAIS",
    blocks: [
      { kind: "paragraph", text: "Esta política poderá ser atualizada para acompanhar mudanças nos procedimentos da loja ou na legislação vigente." },
      { kind: "paragraph", text: "Nenhuma disposição desta política tem a finalidade de limitar ou excluir os direitos garantidos ao consumidor pelo Código de Defesa do Consumidor." },
    ],
  },
];

export default function ReturnsPolicyPage() {
  return <LegalPolicyPage
    title="Política de Trocas e Devoluções"
    updatedAt="28 de novembro de 2026"
    introduction={[
      "Na PULSO®, queremos que sua experiência de compra seja a melhor possível. Por isso, estabelecemos esta Política de Trocas e Devoluções para orientar nossos clientes sobre os procedimentos, prazos e condições para solicitar uma troca ou devolução.",
      "Ao realizar uma compra em nosso site, recomendamos a leitura das condições abaixo.",
    ]}
    sections={sections}
  />;
}
