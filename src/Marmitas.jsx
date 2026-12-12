import { useEffect, useState } from 'react'
import './Marmitas.css'
import { API_URL } from './config'

const MAX_CARNES = 2
const MAX_QUANTIDADE_BEBIDA = 10

// ===== VALORES PADRÃO DE BEBIDA =====
const REFRIGERANTE_TAMANHOS_PADRAO = [
  { id: 'padrao-tam-lata', nome: 'Lata', preco: 5.0 },
  { id: 'padrao-tam-600ml', nome: '600 ml', preco: 7.5 },
  { id: 'padrao-tam-2l', nome: '2 Litros', preco: 12.0 }
]

const REFRIGERANTE_SABORES_PADRAO = [
  { id: 'padrao-sabor-coca', nome: 'Coca-Cola' },
  { id: 'padrao-sabor-guarana', nome: 'Guaraná' },
  { id: 'padrao-sabor-fanta-laranja', nome: 'Fanta Laranja' },
  { id: 'padrao-sabor-fanta-uva', nome: 'Fanta Uva' },
  { id: 'padrao-sabor-sprite', nome: 'Sprite' }
]

const AGUA_TIPOS_PADRAO = [
  { id: 'padrao-agua-semgas', nome: 'Água sem gás', preco: 3.0 },
  { id: 'padrao-agua-comgas', nome: 'Água com gás', preco: 3.5 }
]

// ===== ÍCONES VETORIAIS (SVG OUTLINE NÍTIDOS) =====

function IconeVoltar({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m12 19-7-7 7-7" />
      <path d="M19 12H5" />
    </svg>
  )
}

function IconeProteina({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 2v20" />
      <path d="M18 2a3 3 0 0 0-3 3v5a2 2 0 0 0 2 2h2" />
      <path d="M6 2v6a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V2" />
      <path d="M8 10v12" />
    </svg>
  )
}

function IconeGuarnicao({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
      <path d="M2 21c0-3 1.85-5.36 5.08-6" />
    </svg>
  )
}

function IconeBebida({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 8 1.75 12.28A2 2 0 0 0 9.73 22h4.54a2 2 0 0 0 1.98-1.72L18 8" />
      <path d="M5 8h14" />
      <path d="M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0" />
      <path d="m12 8 1-6h2" />
    </svg>
  )
}

function IconeRecibo({ size = 18 }) {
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
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1Z" />
      <path d="M8 7h8" />
      <path d="M8 11h8" />
      <path d="M8 15h5" />
    </svg>
  )
}

function IconeLixeira({ size = 15 }) {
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
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    </svg>
  )
}

function dataHojeLocal() {
  const hoje = new Date()
  const ano = hoje.getFullYear()
  const mes = String(hoje.getMonth() + 1).padStart(2, '0')
  const dia = String(hoje.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

function Marmitas({ voltar, continuar }) {
  const [carne, setCarne] = useState([])
  const [guarnicao, setGuarnicao] = useState([])
  const [observacaoMarmita, setObservacaoMarmita] = useState('')
  const [marmitasSelecionadas, setMarmitasSelecionadas] = useState([])

  // ===== SISTEMA MULTI-BEBIDAS =====
  const [bebidas, setBebidas] = useState([])

  // Formulário do seletor
  const [abaBebida, setAbaBebida] = useState('nenhuma') // 'nenhuma' | 'refrigerante' | 'agua'
  const [refriTamanhoSel, setRefriTamanhoSel] = useState(REFRIGERANTE_TAMANHOS_PADRAO[1]) // padrão 600ml
  const [refriSaborSel, setRefriSaborSel] = useState('Fanta Laranja')
  const [saborCustomAtivo, setSaborCustomAtivo] = useState(false)
  const [saborCustomTexto, setSaborCustomTexto] = useState('')
  const [aguaSel, setAguaSel] = useState(AGUA_TIPOS_PADRAO[0])

  const [cardapio, setCardapio] = useState(null)
  const [lojaAberta, setLojaAberta] = useState(true)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    async function carregarCardapio() {
      try {
        setCarregando(true)
        setErro('')

        const dataHoje = dataHojeLocal()
        const [respostaLoja, respostaCardapio] = await Promise.all([
          fetch(`${API_URL}/loja/status`).catch(() => null),
          fetch(`${API_URL}/cardapios/${dataHoje}`)
        ])

        if (respostaLoja && respostaLoja.ok) {
          const dadosLoja = await respostaLoja.json().catch(() => ({}))
          if (dadosLoja.aberta === false) {
            setLojaAberta(false)
            return
          }
          setLojaAberta(true)
        }

        if (!respostaCardapio.ok) {
          throw new Error('Nenhum cardápio disponível para hoje.')
        }

        const dados = await respostaCardapio.json()
        setCardapio(dados)
      } catch (erro) {
        console.error(erro)
        setErro(erro.message)
      } finally {
        setCarregando(false)
      }
    }

    carregarCardapio()

    let buscandoCardapio = false
    const intervalo = setInterval(async () => {
      if (document.visibilityState === 'hidden' || buscandoCardapio) return
      buscandoCardapio = true
      try {
        const [respostaLoja, respostaCardapio] = await Promise.all([
          fetch(`${API_URL}/loja/status`).catch(() => null),
          fetch(`${API_URL}/cardapios/${dataHojeLocal()}`)
        ])
        if (respostaLoja && respostaLoja.ok) {
          const dadosLoja = await respostaLoja.json().catch(() => ({}))
          if (typeof dadosLoja.aberta === 'boolean') setLojaAberta(dadosLoja.aberta)
        }
        if (respostaCardapio.ok) {
          setCardapio(await respostaCardapio.json())
        }
      } catch {
        // falha silenciosa em segundo plano
      } finally {
        buscandoCardapio = false
      }
    }, 60000)

    return () => clearInterval(intervalo)
  }, [])

  if (carregando) {
    return (
      <div className="marmitas-page marmitas-carregando">
        <h2>Carregando cardápio...</h2>
      </div>
    )
  }

  if (!lojaAberta) {
    return (
      <div className="marmitas-page marmitas-erro">
        <h2>Restaurante fechado no momento</h2>
        <p>Nosso atendimento para pedidos online é de Segunda a Sábado, das 11:00 às 14:00.</p>
        <button onClick={voltar} className="voltar-erro-btn">
          ← Voltar para a tela inicial
        </button>
      </div>
    )
  }

  if (erro) {
    return (
      <div className="marmitas-page marmitas-erro">
        <h2>Cardápio indisponível</h2>
        <p>{erro}</p>
        <button onClick={voltar} className="voltar-erro-btn">
          ← Voltar para a tela inicial
        </button>
      </div>
    )
  }

  function opcoesPorCategoria(categoria) {
    const doCardapio = (cardapio && Array.isArray(cardapio.opcoes))
      ? cardapio.opcoes.filter((opcao) => opcao && opcao.categoria === categoria)
      : []

    if (doCardapio.length > 0) return doCardapio

    if (categoria === 'refrigerante_tamanho') return REFRIGERANTE_TAMANHOS_PADRAO
    if (categoria === 'refrigerante_sabor') return REFRIGERANTE_SABORES_PADRAO
    if (categoria === 'agua') return AGUA_TIPOS_PADRAO

    return doCardapio
  }

  function limparEscolhas() {
    setCarne([])
    setGuarnicao([])
    setObservacaoMarmita('')
    setBebidas([])
    setAbaBebida('nenhuma')
    setSaborCustomAtivo(false)
    setSaborCustomTexto('')
    setRefriTamanhoSel(REFRIGERANTE_TAMANHOS_PADRAO[1])
    setRefriSaborSel('Fanta Laranja')
    setAguaSel(AGUA_TIPOS_PADRAO[0])
  }

  function alternarCarne(nome) {
    setCarne((atual) => {
      const jaSelecionada = atual.includes(nome)
      if (jaSelecionada) {
        return atual.filter((item) => item !== nome)
      }
      if (atual.length >= MAX_CARNES) {
        return atual
      }
      return [...atual, nome]
    })
  }

  function alternarGuarnicao(nome) {
    setGuarnicao((atual) =>
      atual.includes(nome)
        ? atual.filter((item) => item !== nome)
        : [...atual, nome]
    )
  }

  // ===== ADICIONAR REFRIGERANTE =====
  const listaTamanhos = opcoesPorCategoria('refrigerante_tamanho')
  const refriTamanhoAtual = listaTamanhos.find(
    (t) => String(t.nome).trim().toLowerCase() === String(refriTamanhoSel?.nome || refriTamanhoSel).trim().toLowerCase()
  ) || listaTamanhos[1] || REFRIGERANTE_TAMANHOS_PADRAO[1]

  const listaAguas = opcoesPorCategoria('agua')
  const aguaAtual = listaAguas.find(
    (a) => String(a.nome).trim().toLowerCase() === String(aguaSel?.nome || aguaSel).trim().toLowerCase()
  ) || listaAguas[0] || AGUA_TIPOS_PADRAO[0]

  function adicionarRefrigerante() {
    const saborFinal = saborCustomAtivo ? saborCustomTexto.trim() : refriSaborSel

    if (!saborFinal) {
      alert('Selecione ou digite o sabor do refrigerante.')
      return
    }

    const idUnico = `refri-${refriTamanhoAtual.nome}-${saborFinal}`
    const precoUnitario = Number(refriTamanhoAtual.preco)

    setBebidas((atuais) => {
      const existente = atuais.find((b) => b.id === idUnico)
      if (existente) {
        return atuais.map((b) =>
          b.id === idUnico
            ? { ...b, quantidade: Math.min(MAX_QUANTIDADE_BEBIDA, b.quantidade + 1) }
            : b
        )
      }
      return [
        ...atuais,
        {
          id: idUnico,
          tipo: 'refrigerante',
          nome: `${refriTamanhoAtual.nome} • ${saborFinal}`,
          sabor: saborFinal,
          tamanho: refriTamanhoAtual.nome,
          preco: precoUnitario,
          quantidade: 1
        }
      ]
    })

    if (saborCustomAtivo) {
      setSaborCustomTexto('')
      setSaborCustomAtivo(false)
    }
  }

  // ===== ADICIONAR ÁGUA =====
  function adicionarAgua() {
    const idUnico = `agua-${aguaAtual.nome}`
    const precoUnitario = Number(aguaAtual.preco)

    setBebidas((atuais) => {
      const existente = atuais.find((b) => b.id === idUnico)
      if (existente) {
        return atuais.map((b) =>
          b.id === idUnico
            ? { ...b, quantidade: Math.min(MAX_QUANTIDADE_BEBIDA, b.quantidade + 1) }
            : b
        )
      }
      return [
        ...atuais,
        {
          id: idUnico,
          tipo: 'agua',
          nome: aguaAtual.nome,
          sabor: '',
          tamanho: 'Garrafa',
          preco: precoUnitario,
          quantidade: 1
        }
      ]
    })
  }

  function alterarQtdBebida(id, delta) {
    setBebidas((atuais) =>
      atuais
        .map((b) => {
          if (b.id === id) {
            const novaQtd = b.quantidade + delta
            return novaQtd > 0 ? { ...b, quantidade: Math.min(MAX_QUANTIDADE_BEBIDA, novaQtd) } : null
          }
          return b
        })
        .filter(Boolean)
    )
  }

  function removerBebida(id) {
    setBebidas((atuais) => atuais.filter((b) => b.id !== id))
  }

  // ===== CÁLCULOS MATEMÁTICOS =====
  const precoMarmita = (cardapio && cardapio.preco !== undefined && cardapio.preco !== null) ? Number(cardapio.preco) : 10.0
  const totalBebidas = bebidas.reduce(
    (acc, item) => acc + Number(item.preco) * Number(item.quantidade),
    0
  )
  const marmitaAtualSelecionada = carne.length > 0
  const totalMarmitasSalvas = marmitasSelecionadas.reduce((total, item) => total + Number(item.preco_marmita || 0), 0)
  const totalBebidasSalvas = marmitasSelecionadas.reduce((total, item) => total + Number(item.preco_bebida || 0), 0)
  const totalGeral = totalMarmitasSalvas + totalBebidasSalvas + (marmitaAtualSelecionada ? precoMarmita + totalBebidas : 0)
  const totalBebidasQtd = bebidas.reduce((acc, item) => acc + item.quantidade, 0)

  function montarMarmitaAtual() {
    const nomesRefris = bebidas
      .filter((b) => b.tipo === 'refrigerante')
      .map((b) => `${b.quantidade}x ${b.sabor} (${b.tamanho})`)
      .join(', ')
    const nomesAguas = bebidas
      .filter((b) => b.tipo === 'agua')
      .map((b) => `${b.quantidade}x ${b.nome}`)
      .join(', ')

    return {
      carne: carne.join(', '),
      guarnicao: guarnicao.join(', '),
      observacao: observacaoMarmita.trim(),
      refrigerante_sabor: nomesRefris,
      refrigerante_tamanho: bebidas.filter((b) => b.tipo === 'refrigerante').map((b) => b.tamanho).join(', '),
      agua_tipo: nomesAguas,
      bebida_quantidade: totalBebidasQtd,
      bebidas,
      preco_marmita: precoMarmita,
      preco_bebida: totalBebidas,
      preco: precoMarmita + totalBebidas,
      valor_cobrar: precoMarmita + totalBebidas
    }
  }

  function adicionarOutraMarmita() {
    if (carne.length === 0) {
      alert('Por favor, selecione pelo menos uma opção de proteína para sua marmita.')
      return
    }

    if (marmitasSelecionadas.length >= 19) {
      alert('Você pode adicionar até 20 marmitas por pedido.')
      return
    }

    setMarmitasSelecionadas((atuais) => [...atuais, montarMarmitaAtual()])
    limparEscolhas()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function tentarContinuar() {
    if (marmitaAtualSelecionada) {
      continuar({ marmitas: [...marmitasSelecionadas, montarMarmitaAtual()] })
      return
    }
    if (marmitasSelecionadas.length > 0) {
      continuar({ marmitas: marmitasSelecionadas })
      return
    }
    alert('Por favor, selecione pelo menos uma opção de proteína para sua marmita.')
  }

  return (
    <div className="marmitas-page">

      {/* CABEÇALHO */}
      <header className="marmitas-header">
        <button
          type="button"
          className="marmitas-voltar-btn"
          onClick={voltar}
          title="Voltar para a página inicial"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: '#FFFFFF',
            border: '1.5px solid #D4C9BC',
            borderRadius: '20px',
            padding: '6px 14px',
            color: '#2E1E1E',
            fontSize: '13px',
            fontWeight: 500,
            cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.06)'
          }}
        >
          <IconeVoltar size={18} />
          <span>Voltar</span>
        </button>

        <div className="marmitas-logo" style={{ textAlign: 'center' }}>
          <h1 style={{ margin: 0, color: '#6E2636', fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: '13px', letterSpacing: '0.5px', fontWeight: 700 }}>
            EL SHADDAY
          </h1>
          <span style={{ color: '#8A6D3B', fontSize: '10px', letterSpacing: '2px', display: 'block', marginTop: '1px', fontWeight: 600 }}>
            — RESTAURANTE —
          </span>
        </div>

        <div className="marmitas-header-dir" style={{ width: '80px' }}></div>
      </header>

      {/* TÍTULO PRINCIPAL */}
      <section className="titulo-marmita">
        <h2>{marmitasSelecionadas.length ? `Monte a Marmita ${marmitasSelecionadas.length + 1}` : 'Monte sua Marmita'}</h2>
        <p>Escolha as opções de hoje</p>
      </section>

      {/* CONTAINER CENTRAL DOS CARDS */}
      <main className="marmitas-container">

        {/* PASSO 1: PROTEÍNA */}
        <section className="escolha">
          <div className="escolha-cabecalho">
            <div className="escolha-icon">
              <IconeProteina size={18} />
            </div>
            <h3>1. Escolha a sua proteína ({carne.length}/{MAX_CARNES})</h3>
          </div>

          <div className="escolha-conteudo">
            <div className="opcoes-lista">
              {opcoesPorCategoria('carne').map((opcao) => {
                const selecionada = carne.includes(opcao.nome)
                const desabilitada = !selecionada && carne.length >= MAX_CARNES

                return (
                  <label
                    key={opcao.id || opcao.nome}
                    className={`opcao-item ${selecionada ? 'opcao-item-selecionada' : ''} ${desabilitada ? 'opcao-desabilitada' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={selecionada}
                      disabled={desabilitada}
                      onChange={() => alternarCarne(opcao.nome)}
                    />
                    <span>{opcao.nome}</span>
                  </label>
                )
              })}
            </div>
          </div>
        </section>

        {/* PASSO 2: GUARNIÇÕES */}
        <section className="escolha">
          <div className="escolha-cabecalho">
            <div className="escolha-icon">
              <IconeGuarnicao size={18} />
            </div>
            <h3>2. Escolha as guarnições</h3>
          </div>

          <div className="escolha-conteudo">
            <div className="opcoes-grid-guarnicoes">
              {opcoesPorCategoria('guarnicao').map((opcao) => {
                const selecionada = guarnicao.includes(opcao.nome)
                return (
                  <label
                    key={opcao.id || opcao.nome}
                    className={`opcao-item ${selecionada ? 'opcao-item-selecionada' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={selecionada}
                      onChange={() => alternarGuarnicao(opcao.nome)}
                    />
                    <span>{opcao.nome}</span>
                  </label>
                )
              })}
            </div>
          </div>
        </section>

        <section className="escolha escolha-observacao">
          <div className="escolha-cabecalho">
            <div className="escolha-icon" aria-hidden="true">✎</div>
            <h3>3. Observação desta marmita (opcional)</h3>
          </div>
          <div className="escolha-conteudo">
            <textarea
              className="marmita-observacao-input"
              value={observacaoMarmita}
              onChange={(evento) => setObservacaoMarmita(evento.target.value)}
              placeholder="Ex.: sem salada, molho à parte..."
              maxLength={500}
              rows={3}
              aria-label="Observação desta marmita"
            />
          </div>
        </section>

        {/* PASSO 4: BEBIDAS */}
        <section className="escolha escolha-bebida">
          <div className="escolha-cabecalho">
            <div className="escolha-icon">
              <IconeBebida size={18} />
            </div>
            <h3>4. Escolha sua bebida (opcional)</h3>
          </div>

          <div className="escolha-conteudo">

            <div className="bebida-abas">
              <button
                type="button"
                className={`bebida-aba-btn ${abaBebida === 'nenhuma' ? 'bebida-aba-ativa' : ''}`}
                onClick={() => {
                  setAbaBebida('nenhuma')
                  setBebidas([])
                }}
              >
                Sem bebida
              </button>

              <button
                type="button"
                className={`bebida-aba-btn ${abaBebida === 'refrigerante' ? 'bebida-aba-ativa' : ''}`}
                onClick={() => setAbaBebida('refrigerante')}
              >
                Refrigerante
              </button>

              <button
                type="button"
                className={`bebida-aba-btn ${abaBebida === 'agua' ? 'bebida-aba-ativa' : ''}`}
                onClick={() => setAbaBebida('agua')}
              >
                Água
              </button>
            </div>

            {/* PAINEL SEM BEBIDA */}
            {abaBebida === 'nenhuma' && (
              <div className="bebida-sem-escolha-bloco">
                <p>✓ Nenhuma bebida selecionada para este pedido.</p>
                <span>Caso deseje adicionar, clique em <strong>Refrigerante</strong> ou <strong>Água</strong> acima.</span>
              </div>
            )}

            {/* PAINEL REFRIGERANTE */}
            {abaBebida === 'refrigerante' && (
              <div className="bebida-montador">
                <p className="bebida-subtitulo">1. Escolha o tamanho:</p>
                <div className="bebida-tamanhos-grid">
                  {listaTamanhos.map((opcao) => {
                    const ativo = String(refriTamanhoAtual.nome).trim().toLowerCase() === String(opcao.nome).trim().toLowerCase()

                    return (
                      <button
                        type="button"
                        key={opcao.id || opcao.nome}
                        className={`bebida-tamanho-card ${ativo ? 'bebida-tamanho-ativo' : ''}`}
                        onClick={() => setRefriTamanhoSel(opcao)}
                      >
                        {opcao.nome} • R$ {Number(opcao.preco).toFixed(2).replace('.', ',')}
                      </button>
                    )
                  })}
                </div>

                <p className="bebida-subtitulo">2. Escolha o sabor:</p>
                <div className="bebida-sabores">
                  {opcoesPorCategoria('refrigerante_sabor').map((opcao) => {
                    const ativo = !saborCustomAtivo && refriSaborSel === opcao.nome

                    return (
                      <button
                        type="button"
                        key={opcao.id || opcao.nome}
                        className={`bebida-sabor-chip ${ativo ? 'bebida-sabor-ativo' : ''}`}
                        onClick={() => {
                          setSaborCustomAtivo(false)
                          setRefriSaborSel(opcao.nome)
                        }}
                      >
                        {ativo ? `✓ ${opcao.nome}` : opcao.nome}
                      </button>
                    )
                  })}

                  <button
                    type="button"
                    className={`bebida-sabor-chip bebida-sabor-custom ${saborCustomAtivo ? 'bebida-sabor-ativo' : ''}`}
                    onClick={() => {
                      setSaborCustomAtivo(true)
                      setRefriSaborSel('')
                    }}
                  >
                    + Outro sabor
                  </button>
                </div>

                {saborCustomAtivo && (
                  <input
                    type="text"
                    className="bebida-sabor-input"
                    placeholder="Digite o sabor (ex: Sprite Zero, Guaraná Jesus...)"
                    value={saborCustomTexto}
                    onChange={(e) => setSaborCustomTexto(e.target.value)}
                    maxLength={40}
                    autoFocus
                  />
                )}

                <button
                  type="button"
                  className="adicionar-bebida-btn"
                  onClick={adicionarRefrigerante}
                >
                  + Adicionar refrigerante (R$ {Number(refriTamanhoAtual.preco).toFixed(2).replace('.', ',')})
                </button>
              </div>
            )}

            {/* PAINEL ÁGUA */}
            {abaBebida === 'agua' && (
              <div className="bebida-montador">
                <p className="bebida-subtitulo">Escolha o tipo de água:</p>
                <div className="bebida-tamanhos-grid">
                  {listaAguas.map((opcao) => {
                    const ativo = String(aguaAtual.nome).trim().toLowerCase() === String(opcao.nome).trim().toLowerCase()

                    return (
                      <button
                        type="button"
                        key={opcao.id || opcao.nome}
                        className={`bebida-tamanho-card ${ativo ? 'bebida-tamanho-ativo' : ''}`}
                        onClick={() => setAguaSel(opcao)}
                      >
                        {opcao.nome} • R$ {Number(opcao.preco).toFixed(2).replace('.', ',')}
                      </button>
                    )
                  })}
                </div>

                <button
                  type="button"
                  className="adicionar-bebida-btn"
                  onClick={adicionarAgua}
                >
                  + Adicionar {aguaAtual.nome} (R$ {Number(aguaAtual.preco).toFixed(2).replace('.', ',')})
                </button>
              </div>
            )}

            {/* LISTA DE BEBIDAS ADICIONADAS */}
            {bebidas.length > 0 ? (
              <div className="bebidas-selecionadas-bloco">
                <h4 className="bebidas-selecionadas-titulo">Bebidas no seu pedido:</h4>

                <div className="bebidas-lista">
                  {bebidas.map((item) => (
                    <div className="bebida-item-linha" key={item.id}>
                      <div className="bebida-item-info">
                        <span className="bebida-item-nome">{item.nome}</span>
                        <span className="bebida-item-preco">
                          R$ {(item.preco * item.quantidade).toFixed(2).replace('.', ',')}
                        </span>
                      </div>

                      <div className="bebida-item-acoes">
                        <div className="quantidade-stepper">
                          <button
                            type="button"
                            onClick={() => alterarQtdBebida(item.id, -1)}
                            title="Diminuir"
                          >
                            −
                          </button>
                          <span className="quantidade-valor">{item.quantidade}</span>
                          <button
                            type="button"
                            onClick={() => alterarQtdBebida(item.id, 1)}
                            disabled={item.quantidade >= MAX_QUANTIDADE_BEBIDA}
                            title="Aumentar"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          className="bebida-remover-btn"
                          onClick={() => removerBebida(item.id)}
                          title="Remover"
                        >
                          <IconeLixeira size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bebidas-vazio-aviso">
                <span>Nenhuma bebida adicionada no momento.</span>
              </div>
            )}

          </div>
        </section>

        {/* RESUMO DO SEU PEDIDO */}
        <section className="resumo">
          <div className="resumo-cabecalho">
            <IconeRecibo size={18} />
            <h3>Resumo do seu pedido</h3>
          </div>

          <div className="resumo-extrato">
            {marmitasSelecionadas.map((marmita, indice) => (
              <div className="resumo-marmita-salva" key={`marmita-salva-${indice}`}>
                <div className="resumo-linha">
                  <strong>Marmita {indice + 1}</strong>
                  <span className="resumo-linha-valor">R$ {Number(marmita.preco_marmita || 0).toFixed(2).replace('.', ',')}</span>
                </div>
                <div className="resumo-pills">
                  {marmita.carne && <span className="resumo-pill-tag">{marmita.carne}</span>}
                  {marmita.guarnicao && <span className="resumo-pill-tag">{marmita.guarnicao}</span>}
                </div>
                {marmita.observacao && <p className="resumo-marmita-observacao">Obs.: {marmita.observacao}</p>}
                {(marmita.refrigerante_sabor || marmita.agua_tipo) && (
                  <p className="resumo-marmita-bebida">Bebida: {[marmita.refrigerante_sabor, marmita.agua_tipo].filter(Boolean).join(' + ')}</p>
                )}
                {Number(marmita.preco_bebida) > 0 && <p className="resumo-marmita-bebida">Bebidas: R$ {Number(marmita.preco_bebida).toFixed(2).replace('.', ',')}</p>}
                <button type="button" className="remover-marmita-salva" onClick={() => setMarmitasSelecionadas((atuais) => atuais.filter((_, i) => i !== indice))}>
                  Remover
                </button>
              </div>
            ))}

            <div className="resumo-linha">
              <span className="resumo-linha-titulo">Marmita {marmitasSelecionadas.length + 1}</span>
              <span className="resumo-linha-valor">
                {marmitaAtualSelecionada ? `R$ ${precoMarmita.toFixed(2).replace('.', ',')}` : 'Em montagem'}
              </span>
            </div>

            <div className="resumo-pills">
              {carne.length > 0 && (
                <span className="resumo-pill-tag">{carne.join(', ')}</span>
              )}
              {guarnicao.length > 0 && (
                <span className="resumo-pill-tag">{guarnicao.join(', ')}</span>
              )}
              {carne.length === 0 && (
                <span className="resumo-pill-tag resumo-pill-pendente">
                  Proteína não escolhida
                </span>
              )}
            </div>
            {observacaoMarmita.trim() && (
              <p className="resumo-marmita-observacao">Obs.: {observacaoMarmita.trim()}</p>
            )}

            {/* LISTA DE TODAS AS BEBIDAS ADICIONADAS */}
            {bebidas.length === 0 && (
              <div className="resumo-linha resumo-linha-bebida">
                <span className="resumo-linha-titulo">Bebida: Sem bebida</span>
                <span className="resumo-linha-valor">R$ 0,00</span>
              </div>
            )}

            {bebidas.length > 0 && (
              <div className="resumo-bebidas-lista">
                {bebidas.map((b) => (
                  <div className="resumo-linha resumo-linha-bebida" key={b.id}>
                    <span className="resumo-linha-titulo">
                      {b.quantidade} x {b.nome}
                    </span>
                    <span className="resumo-linha-valor">
                      + R$ {(b.preco * b.quantidade).toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="resumo-divisor"></div>

            {/* TOTAL CORRETAMENTE CALCULADO */}
            <div className="resumo-linha-total">
              <span>Total: R$ {totalGeral.toFixed(2).replace('.', ',')}</span>
            </div>
          </div>

          {marmitasSelecionadas.length < 19 && (
            <button
              type="button"
              className="adicionar-marmita-btn"
              onClick={adicionarOutraMarmita}
              disabled={!marmitaAtualSelecionada}
            >
              + Adicionar outra marmita
            </button>
          )}

          <button
            type="button"
            className="continuar-btn"
            onClick={tentarContinuar}
          >
            Continuar Pedido →
          </button>

          <button
            type="button"
            className="limpar-btn"
            onClick={limparEscolhas}
          >
            Limpar escolhas
          </button>
        </section>

      </main>

    </div>
  )
}

export default Marmitas
