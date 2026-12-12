import {
  Phone,
  MapPin,
  Clock,
  Heart,
  ArrowRight,
  Bike
} from 'lucide-react'
import './Home.css'
import marmitaHero from './assets/marmita-hero.jpg'

// ===== ÍCONES VETORIAIS (SVG OUTLINE) =====
function IconeMarmita({ size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Vapor */}
      <path d="M8 6.5c0-1 1-1.25 1-2.25S8 3 8 2" />
      <path d="M12 6.5c0-1 1-1.25 1-2.25S12 3 12 2" />
      <path d="M16 6.5c0-1 1-1.25 1-2.25S16 3 16 2" />
      {/* Tampa */}
      <rect x="2.75" y="8.5" width="18.5" height="2.75" rx="1.35" />
      {/* Pote */}
      <path d="M4.5 11.25l1.2 7.35a2 2 0 0 0 2 1.65h8.6a2 2 0 0 0 2-1.65l1.2-7.35" />
    </svg>
  )
}

// Dados de contato e links diretos
const TELEFONE = '61 99437-4490'
const WHATSAPP_LINK = 'https://wa.me/5561994374490'
const ENDERECO = 'QR 202 Conjunto E, 3 — Santa Maria, Brasília - DF, 72502-409, Brasil'
const GOOGLE_MAPS_LINK =
  'https://www.google.com/maps/search/?api=1&query=QR+202+Conjunto+E,+3+-+Santa+Maria,+Bras%C3%ADlia+-+DF,+72502-409'
const FUNCIONAMENTO = 'Segunda a Sábado, das 11:00 às 14:00'

function Home({ irParaPedido, pedidosEmAndamento = [], acompanharPedido }) {
  return (
    <div className="home-page">

      {/* ===== HEADER COM LOGO CENTRALIZADO ===== */}
      <header className="home-header">
        <div className="home-container home-header-inner">

          {/* Espaçadores laterais para manter o logo perfeitamente centralizado */}
          <div className="home-header-spacer"></div>

          <div className="home-logo">
            <span className="home-logo-nome">EL SHADDAY</span>
            <span className="home-logo-sub">— RESTAURANTE —</span>
          </div>

          <div className="home-header-spacer"></div>

        </div>
      </header>

      <main>

        {/* ===== HERO ===== */}
        <section className="home-hero">
          <div className="home-container home-hero-inner">

            <div className="home-hero-texto">

              <a
                href={GOOGLE_MAPS_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="home-localizacao"
                title="Abrir no Google Maps"
              >
                <MapPin size={14} aria-hidden="true" />
                Santa Maria, Brasília
              </a>

              <h1>Comida feita com carinho, pronta pra você</h1>

              <p className="home-hero-sub">
                Sabor caseiro preparado todos os dias para você.
              </p>

              <button
                type="button"
                className="home-btn-pedido"
                onClick={irParaPedido}
              >
                Fazer Pedido
                <ArrowRight size={16} aria-hidden="true" />
              </button>

              {pedidosEmAndamento.map((pedidoEmAndamento) => (
                <button
                  type="button"
                  className="home-pedido-andamento"
                  key={pedidoEmAndamento.codigo_rastreio || pedidoEmAndamento.id}
                  onClick={() => acompanharPedido(pedidoEmAndamento)}
                >
                  <span className="home-pedido-andamento-texto">
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <Bike size={16} aria-hidden="true" />
                      <span>Você tem um pedido em andamento!</span>
                    </strong>
                    <span>Pedido #{pedidoEmAndamento.id}</span>
                  </span>
                  <span className="home-pedido-andamento-link">
                    Acompanhar Pedido em Tempo Real <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </button>
              ))}

              <span className="home-pilula">
                <Heart size={13} aria-hidden="true" />
                Feita na hora, com sabor de casa.
              </span>

            </div>

            <div className="home-hero-imagem">
              <img
                src={marmitaHero}
                alt="Marmita com arroz, feijão, bife, farofa, salada e batata frita"
              />
            </div>

          </div>
        </section>

        {/* ===== SEU ALMOÇO, DO SEU JEITO ===== */}
        <section className="home-secao">
          <div className="home-container">

            <h2 className="home-secao-titulo">Seu almoço, do seu jeito</h2>

            <div className="home-opcoes">

              <button
                type="button"
                className="home-opcao"
                onClick={irParaPedido}
              >
                <span className="home-opcao-icone">
                  <IconeMarmita size={30} />
                </span>

                <span className="home-opcao-texto">
                  <strong>MARMITAS</strong>
                  <span>Comida caseira feita na hora, pronta para o seu dia.</span>
                </span>

                <span className="home-opcao-cta">
                  <span className="home-opcao-cta-texto">Fazer pedido</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </span>
              </button>

            </div>

          </div>
        </section>

        {/* ===== ESTAMOS POR AQUI ===== */}
        <section className="home-secao home-secao-contato">
          <div className="home-container">

            <h2 className="home-secao-titulo">Estamos por aqui</h2>

            <div className="home-info-grade">

              <div className="home-info">
                <div className="home-info-topo">
                  <Phone size={16} aria-hidden="true" />
                  <span>Telefone / WhatsApp</span>
                </div>
                <a
                  className="home-info-valor home-info-link"
                  href={WHATSAPP_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {TELEFONE}
                </a>
              </div>

              {/* CARD DE ENDEREÇO COM LINK DIRETO PRO GOOGLE MAPS */}
              <div className="home-info">
                <div className="home-info-topo">
                  <MapPin size={16} aria-hidden="true" />
                  <span>Endereço</span>
                </div>
                <a
                  className="home-info-valor home-info-link home-info-endereco-link"
                  href={GOOGLE_MAPS_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Abrir no Google Maps"
                >
                  {ENDERECO}
                </a>
              </div>

              <div className="home-info">
                <div className="home-info-topo">
                  <Clock size={16} aria-hidden="true" />
                  <span>Funcionamento</span>
                </div>
                <p className="home-info-valor">{FUNCIONAMENTO}</p>
              </div>

            </div>

          </div>
        </section>

      </main>

      {/* ===== FOOTER ===== */}
      <footer className="home-footer">
        <div className="home-container home-footer-inner">

          <div className="home-logo">
            <span className="home-logo-nome">EL SHADDAY</span>
            <span className="home-logo-sub">— RESTAURANTE —</span>
          </div>

          <p>© El Shadday Restaurante. Todos os direitos reservados.</p>

        </div>
      </footer>

    </div>
  )
}

export default Home
