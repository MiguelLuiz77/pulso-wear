import type { Metadata } from "next";
import { LegalPolicyPage, type PolicySection } from "@/components/legal-policy-page";

export const metadata: Metadata = {
  title: "Política de Privacidade | PULSO®",
  description: "Saiba como a PULSO® coleta, utiliza, armazena e protege seus dados pessoais.",
};

const sections: PolicySection[] = [
  {
    title: "1. QUEM SOMOS",
    blocks: [
      { kind: "paragraph", text: "A PULSO® é uma loja virtual de vestuário, especializada em moda urbana, que comercializa seus produtos por meio de canais digitais." },
      {
        kind: "contact-list",
        items: [
          { label: "Site", value: "https://pulsowear.com.br", href: "https://pulsowear.com.br" },
          { label: "Instagram", value: "@pulso.ofc", href: "https://www.instagram.com/pulso.ofc/" },
          { label: "WhatsApp", value: "(12) 99753-7258", href: "https://wa.me/5512997537258" },
          { label: "CNPJ", value: "69.565.840/0001-06" },
          { label: "Razão social", value: "69.565.840 CARLOS GIOVANNI DA SILVA" },
        ],
      },
      { kind: "paragraph", text: "Para fins da LGPD, a empresa responsável pelo tratamento dos dados pessoais será identificada pelos dados cadastrais acima." },
    ],
  },
  {
    title: "2. QUAIS DADOS COLETAMOS",
    blocks: [
      { kind: "paragraph", text: "Podemos coletar os seguintes dados, conforme a interação do cliente com nossa loja:" },
      { kind: "subheading", text: "Dados de identificação" },
      { kind: "list", items: ["Nome completo;", "CPF, quando necessário;", "Data de nascimento, caso solicitada;", "Telefone e endereço de e-mail."] },
      { kind: "subheading", text: "Dados de entrega" },
      { kind: "list", items: ["CEP;", "Endereço completo;", "Número e complemento;", "Bairro, cidade e estado;", "Informações necessárias para a entrega do pedido."] },
      { kind: "subheading", text: "Dados de compra e pagamento" },
      { kind: "list", items: ["Produtos adquiridos;", "Valores das compras;", "Histórico de pedidos;", "Forma de pagamento;", "Informações necessárias para confirmação e acompanhamento do pagamento."] },
      { kind: "paragraph", text: "Os dados completos do cartão de crédito devem ser processados pelo provedor de pagamento utilizado, quando aplicável, não devendo ser armazenados pela PULSO sem necessidade e autorização adequadas." },
      { kind: "subheading", text: "Dados de navegação" },
      { kind: "list", items: ["Endereço IP;", "Tipo de dispositivo e navegador;", "Páginas acessadas;", "Data e horário de acesso;", "Cookies e tecnologias semelhantes, quando utilizados."] },
    ],
  },
  {
    title: "3. PARA QUE UTILIZAMOS SEUS DADOS",
    blocks: [{ kind: "list", items: [
      "Processar e confirmar pedidos;",
      "Identificar pagamentos;",
      "Realizar entregas;",
      "Calcular o frete conforme o endereço informado;",
      "Entrar em contato sobre pedidos;",
      "Prestar atendimento ao cliente;",
      "Informar sobre atualizações e ocorrências relacionadas à compra;",
      "Prevenir fraudes e atividades suspeitas;",
      "Cumprir obrigações legais e fiscais;",
      "Melhorar a experiência de navegação e funcionamento do site;",
      "Enviar ofertas e novidades, quando permitido e conforme as preferências do cliente.",
    ] }],
  },
  {
    title: "4. COMPARTILHAMENTO DE DADOS",
    blocks: [
      { kind: "paragraph", text: "A PULSO não comercializa dados pessoais de seus clientes." },
      { kind: "paragraph", text: "Entretanto, poderá compartilhar informações estritamente necessárias com empresas e prestadores de serviços envolvidos na operação da loja, como:" },
      { kind: "list", items: [
        "Empresas de transporte e logística, para realização das entregas;",
        "InfinitePay, para criação do link e processamento do pagamento; o CPF informado será incluído na descrição das peças do pedido;",
        "Serviços de hospedagem e infraestrutura tecnológica do site;",
        "Prestadores de serviços de segurança, prevenção a fraudes e suporte técnico;",
        "Autoridades públicas, quando houver obrigação legal ou determinação válida.",
      ] },
      { kind: "paragraph", text: "O compartilhamento será limitado ao necessário para cada finalidade." },
    ],
  },
  {
    title: "5. PAGAMENTOS E SEGURANÇA FINANCEIRA",
    blocks: [
      { kind: "paragraph", text: "As transações financeiras poderão ser realizadas por PIX, cartão de crédito ou outros meios disponibilizados pela PULSO." },
      { kind: "paragraph", text: "Os dados necessários à aprovação e ao processamento dos pagamentos poderão ser tratados pelos respectivos prestadores de serviços financeiros." },
      { kind: "paragraph", text: "Para preparar o pagamento, a PULSO envia à InfinitePay os dados necessários ao checkout. O CPF informado aparece na descrição de cada peça do pedido." },
      { kind: "paragraph", text: "A PULSO não solicita senhas bancárias, códigos de segurança enviados por instituições financeiras ou dados de acesso à conta bancária dos clientes." },
    ],
  },
  {
    title: "6. COOKIES E TECNOLOGIAS DE NAVEGAÇÃO",
    blocks: [
      { kind: "paragraph", text: "Nosso site poderá utilizar cookies e tecnologias semelhantes para:" },
      { kind: "list", items: [
        "Permitir o funcionamento adequado da loja;",
        "Manter preferências de navegação;",
        "Entender como os visitantes utilizam o site;",
        "Melhorar o desempenho e a experiência do usuário;",
        "Mensurar campanhas e publicidade, quando aplicável.",
      ] },
      { kind: "paragraph", text: "Quando forem utilizados cookies não essenciais, o site deverá disponibilizar mecanismos adequados de informação e escolha do usuário, conforme a legislação aplicável." },
      { kind: "paragraph", text: "O visitante também poderá configurar seu navegador para bloquear ou excluir cookies, observando que algumas funcionalidades poderão deixar de funcionar corretamente." },
    ],
  },
  {
    title: "7. ARMAZENAMENTO E PROTEÇÃO DOS DADOS",
    blocks: [
      { kind: "paragraph", text: "A PULSO adota medidas técnicas e administrativas razoáveis para proteger os dados pessoais contra acessos não autorizados, perda, alteração, divulgação ou qualquer forma de tratamento inadequado." },
      { kind: "paragraph", text: "Os dados serão armazenados somente pelo período necessário para cumprir as finalidades desta Política, respeitando os prazos legais, regulatórios e fiscais aplicáveis." },
      { kind: "paragraph", text: "Após o encerramento da necessidade de tratamento, os dados poderão ser eliminados ou anonimizados, ressalvadas as hipóteses legais que autorizem sua conservação." },
    ],
  },
  {
    title: "8. DIREITOS DOS CLIENTES",
    blocks: [
      { kind: "paragraph", text: "Nos termos da LGPD, o cliente poderá solicitar:" },
      { kind: "list", items: [
        "Confirmação da existência de tratamento de seus dados;",
        "Acesso aos dados pessoais;",
        "Correção de informações incompletas ou desatualizadas;",
        "Anonimização, bloqueio ou eliminação de dados desnecessários ou tratados irregularmente;",
        "Informações sobre o compartilhamento de dados;",
        "Portabilidade, observadas as normas aplicáveis;",
        "Eliminação dos dados tratados com consentimento, respeitadas as exceções legais;",
        "Revogação do consentimento, quando essa for a base legal utilizada;",
        "Informações sobre as consequências de não fornecer determinados dados.",
      ] },
      { kind: "paragraph", text: "Alguns dados poderão precisar ser mantidos para cumprimento de obrigações legais, regulatórias ou para exercício regular de direitos." },
    ],
  },
  {
    title: "9. CONTATO SOBRE PRIVACIDADE",
    blocks: [
      { kind: "paragraph", text: "Para dúvidas, solicitações ou assuntos relacionados à proteção de dados pessoais, o cliente poderá entrar em contato pelos canais oficiais:" },
      { kind: "contact-list", items: [
        { label: "WhatsApp", value: "(12) 99753-7258", href: "https://wa.me/5512997537258" },
        { label: "Instagram", value: "@pulso.ofc", href: "https://www.instagram.com/pulso.ofc/" },
        { label: "Site", value: "https://pulsowear.com.br", href: "https://pulsowear.com.br" },
      ] },
      { kind: "paragraph", text: "As solicitações serão analisadas e respondidas conforme os procedimentos e prazos previstos na legislação aplicável." },
    ],
  },
  {
    title: "10. PRIVACIDADE DE MENORES DE IDADE",
    blocks: [
      { kind: "paragraph", text: "A PULSO não direciona intencionalmente seus serviços à coleta de dados de crianças." },
      { kind: "paragraph", text: "Caso sejam identificados dados pessoais de crianças ou adolescentes tratados de maneira inadequada, serão adotadas as medidas cabíveis, observando a legislação e o melhor interesse do menor." },
    ],
  },
  {
    title: "11. ALTERAÇÕES DESTA POLÍTICA",
    blocks: [
      { kind: "paragraph", text: "Esta Política de Privacidade poderá ser atualizada para refletir mudanças nos serviços, nas funcionalidades do site ou na legislação aplicável." },
      { kind: "paragraph", text: "A versão mais recente estará disponível nesta página, acompanhada da respectiva data de atualização." },
    ],
  },
  {
    title: "12. DISPOSIÇÕES FINAIS",
    blocks: [
      { kind: "paragraph", text: "Ao utilizar o site da PULSO, o cliente declara estar ciente das informações apresentadas nesta Política de Privacidade." },
      { kind: "paragraph", text: "O tratamento de dados pessoais será realizado de acordo com a legislação brasileira aplicável, especialmente a Lei Geral de Proteção de Dados Pessoais — LGPD." },
    ],
  },
];

export default function PrivacyPolicyPage() {
  return <LegalPolicyPage
    title="Política de Privacidade"
    updatedAt="28 de novembro de 2026"
    introduction={[
      "A PULSO® valoriza a privacidade e a segurança dos seus clientes. Esta Política de Privacidade explica como coletamos, utilizamos, armazenamos e protegemos seus dados pessoais durante a navegação e a realização de compras em nosso site.",
      "Nosso compromisso é tratar suas informações com transparência, responsabilidade e respeito à Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD).",
    ]}
    sections={sections}
  />;
}
