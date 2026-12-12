import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Copy, Plus, X } from 'lucide-react'
import './AdminCardapio.css'
import { API_URL } from './config'
import AdminHeader from './AdminHeader'

const PROTEINAS_SUGERIDAS = [
  'Churrasco',
  'Frango Grelhado',
  'Linguiça Artesanal',
  'Frango Cozido'
]

const GUARNICOES_FIXAS = [
  'Arroz',
  'Feijão',
  'Feijão Tropeiro',
  'Macarrão',
  'Leguminosas',
  'Farofa',
  'Salada (Alface e tomate)',
  'Vinagrete',
  'Maionese'
]

function dataComOffsetISO(diasOffset = 0) {
  const data = new Date()
  data.setDate(data.getDate() + diasOffset)
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

function deslocarDataISO(dataStr, dias) {
  const [ano, mes, dia] = dataStr.split('-').map(Number)
  const d = new Date(ano, mes - 1, dia)
  d.setDate(d.getDate() + dias)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function AdminCardapio({ voltar, pedidos, authToken, logout }) {
  const [data, setData] = useState(() => dataComOffsetISO(0))
  const [preco, setPreco] = useState('18.00')

  const [opcoes, setOpcoes] = useState({
    carne: ['Churrasco', 'Frango Grelhado'],
    guarnicao: ['Arroz', 'Feijão', 'Farofa', 'Salada (Alface e tomate)']
  })

  const [novaOpcao, setNovaOpcao] = useState({
    carne: '',
    guarnicao: ''
  })

  const [modoEdicao, setModoEdicao] = useState(false)
  const [mensagem, setMensagem] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [consultando, setConsultando] = useState(false)
  const [copiandoAnterior, setCopiandoAnterior] = useState(false)
  const [notificacao, setNotificacao] = useState(null)
  const consultaId = useRef(0)
  const timerNotificacaoRef = useRef(null)

  const mostrarNotificacao = useCallback((texto, tipo = 'sucesso') => {
    setNotificacao({ texto, tipo })
    if (timerNotificacaoRef.current) clearTimeout(timerNotificacaoRef.current)
    timerNotificacaoRef.current = setTimeout(() => {
      setNotificacao(null)
    }, 3500)
  }, [])

  useEffect(() => {
    return () => {
      if (timerNotificacaoRef.current) clearTimeout(timerNotificacaoRef.current)
    }
  }, [])

  const verificarCardapio = useCallback(async (dataEscolhida) => {
    if (!dataEscolhida) return
    const idConsulta = ++consultaId.current
    setConsultando(true)

    try {
      const resposta = await fetch(`${API_URL}/cardapios/${dataEscolhida}`)
      if (idConsulta !== consultaId.current) return

      if (resposta.status === 404) {
        setModoEdicao(false)
        setMensagem('Novo cardápio para esta data.')
        return
      }
      if (!resposta.ok) throw new Error('Erro ao consultar cardápio')

      const dados = await resposta.json()
      if (idConsulta !== consultaId.current) return
      setModoEdicao(true)
      setMensagem('Cardápio encontrado. Você está editando.')
      setPreco(String(dados.preco || '18.00'))

      const novasOpcoes = { carne: [], guarnicao: [] }
      ;(Array.isArray(dados.opcoes) ? dados.opcoes : []).forEach((opcao) => {
        if (novasOpcoes[opcao.categoria]) novasOpcoes[opcao.categoria].push(opcao.nome)
      })
      setOpcoes(novasOpcoes)
    } catch (erro) {
      console.error(erro)
      if (idConsulta === consultaId.current) setMensagem('Não foi possível carregar o cardápio do servidor.')
    } finally {
      if (idConsulta === consultaId.current) setConsultando(false)
    }
  }, [])

  useEffect(() => {
    verificarCardapio(dataComOffsetISO(0))
  }, [verificarCardapio])

  async function copiarUltimoCardapio() {
    if (copiandoAnterior || consultando || salvando) return
    setCopiandoAnterior(true)
    try {
      for (let i = 1; i <= 7; i += 1) {
        const dataAnterior = deslocarDataISO(data, -i)
        const resposta = await fetch(`${API_URL}/cardapios/${dataAnterior}`)
        if (resposta.ok) {
          const dados = await resposta.json()
          const novasOpcoes = { carne: [], guarnicao: [] }
          ;(Array.isArray(dados.opcoes) ? dados.opcoes : []).forEach((opcao) => {
            if (novasOpcoes[opcao.categoria]) novasOpcoes[opcao.categoria].push(opcao.nome)
          })
          setPreco(String(dados.preco || '18.00'))
          setOpcoes(novasOpcoes)
          const [, mes, dia] = dataAnterior.split('-')
          mostrarNotificacao(`Opções copiadas do cardápio de ${dia}/${mes}. Revise e salve para publicar.`)
          return
        }
      }
      mostrarNotificacao('Nenhum cardápio encontrado nos últimos 7 dias para copiar.', 'erro')
    } catch {
      mostrarNotificacao('Não foi possível buscar o cardápio anterior.', 'erro')
    } finally {
      setCopiandoAnterior(false)
    }
  }

  async function salvarCardapio() {
    if (salvando || consultando) return

    const valorPreco = Number(String(preco).replace(',', '.'))
    if (!Number.isFinite(valorPreco) || valorPreco <= 0) {
      mostrarNotificacao('Informe um preço válido maior que zero para a marmita.', 'erro')
      return
    }
    if (opcoes.carne.length === 0) {
      mostrarNotificacao('Selecione pelo menos uma proteína para publicar o cardápio.', 'erro')
      return
    }
    if (opcoes.carne.length + opcoes.guarnicao.length > 40) {
      mostrarNotificacao('O cardápio pode ter no máximo 40 opções somadas.', 'erro')
      return
    }

    setSalvando(true)
    try {
      const opcoesFormatadas = Object.entries(opcoes).flatMap(([categoria, itens]) =>
        itens.map((nome) => ({ categoria, nome }))
      )
      const metodo = modoEdicao ? 'PUT' : 'POST'
      const url = modoEdicao ? `${API_URL}/cardapios/${data}` : `${API_URL}/cardapios`
      const resposta = await fetch(url, {
        method: metodo,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ data, preco: valorPreco, opcoes: opcoesFormatadas })
      })
      const resultado = await resposta.json().catch(() => ({}))

      if (!resposta.ok) {
        if (resposta.status === 401) logout?.()
        if (resposta.status === 409 && resultado.id) {
          await verificarCardapio(data)
          setMensagem('Este cardápio já estava salvo. Confira os dados carregados e salve novamente para atualizar.')
        }
        mostrarNotificacao(resultado.erro || 'Erro ao salvar cardápio.', 'erro')
        return
      }

      mostrarNotificacao(modoEdicao ? 'Cardápio atualizado e publicado com sucesso!' : 'Cardápio criado e publicado com sucesso!')
      setMensagem('Cardápio salvo e publicado.')
      setModoEdicao(true)
    } catch (erro) {
      console.error(erro)
      await verificarCardapio(data)
      mostrarNotificacao('A conexão caiu durante o salvamento. Confira os dados antes de tentar novamente.', 'erro')
    } finally {
      setSalvando(false)
    }
  }

  function selecionarData(novaData) {
    if (!novaData) return
    setData(novaData)
    setModoEdicao(false)
    verificarCardapio(novaData)
  }

  function adicionarOpcao(categoria) {
    const nome = novaOpcao[categoria].trim()
    if (!nome) return

    if (opcoes[categoria].some((item) => item.toLocaleLowerCase('pt-BR') === nome.toLocaleLowerCase('pt-BR'))) {
      setNovaOpcao({ ...novaOpcao, [categoria]: '' })
      return
    }

    setOpcoes({
      ...opcoes,
      [categoria]: [...opcoes[categoria], nome]
    })

    setNovaOpcao({
      ...novaOpcao,
      [categoria]: ''
    })
  }

  function alternarOpcao(categoria, nome) {
    setOpcoes((atual) => {
      const jaSelecionada = atual[categoria].includes(nome)
      return {
        ...atual,
        [categoria]: jaSelecionada
          ? atual[categoria].filter((item) => item !== nome)
          : [...atual[categoria], nome]
      }
    })
  }

  const hojeISO = dataComOffsetISO(0)
  const amanhaISO = dataComOffsetISO(1)

  return (
    <div className="admin-page">

      <AdminHeader
        authToken={authToken}
        logout={logout}
        onIrSite={voltar}
        onNotificar={mostrarNotificacao}
      />

      {/* ABAS DE NAVEGAÇÃO DO ADMIN */}
      <div className="admin-abas-nav">
        <button type="button" className="admin-aba-btn admin-aba-ativa">
          Gerenciar Cardápio
        </button>

        <button type="button" className="admin-aba-btn" onClick={pedidos}>
          Pedidos Recebidos
        </button>
      </div>

      <main className="admin-content">

        {notificacao && (
          <div className={`admin-toast admin-toast-${notificacao.tipo}`} role="status">
            <span>{notificacao.texto}</span>
            <button type="button" onClick={() => setNotificacao(null)} aria-label="Fechar aviso">
              <X size={14} />
            </button>
          </div>
        )}

        <section className="admin-card">

          <div className="admin-card-cabecalho">
            <div className="admin-card-cabecalho-topo">
              <div>
                <h2>{modoEdicao ? 'Editar Cardápio do Dia' : 'Criar Cardápio do Dia'}</h2>
                <p className="admin-subtitulo">
                  Prepare o cardápio que estará disponível para os clientes.
                </p>
              </div>
              <button
                type="button"
                className="copiar-cardapio-btn"
                onClick={copiarUltimoCardapio}
                disabled={copiandoAnterior || consultando || salvando}
                title="Copiar proteínas, guarnições e preço do último cardápio cadastrado"
              >
                <Copy size={14} aria-hidden="true" />
                <span>{copiandoAnterior ? 'Buscando...' : 'Copiar último cardápio'}</span>
              </button>
            </div>
          </div>

          <div className="admin-campos-linha">
            <div className="campo">
              <div className="campo-label-linha">
                <label htmlFor="data-cardapio">Data do Cardápio</label>
                <div className="data-atalhos">
                  <button
                    type="button"
                    className={`data-atalho-btn ${data === hojeISO ? 'ativo' : ''}`}
                    onClick={() => selecionarData(hojeISO)}
                  >
                    Hoje
                  </button>
                  <button
                    type="button"
                    className={`data-atalho-btn ${data === amanhaISO ? 'ativo' : ''}`}
                    onClick={() => selecionarData(amanhaISO)}
                  >
                    Amanhã
                  </button>
                </div>
              </div>
              <input
                id="data-cardapio"
                type="date"
                value={data}
                onChange={(e) => selecionarData(e.target.value)}
              />
            </div>

            <div className="campo">
              <label htmlFor="preco-cardapio">Preço da marmita (R$)</label>
              <input
                id="preco-cardapio"
                type="number"
                step="0.50"
                min="0.01"
                placeholder="18.00"
                value={preco}
                onChange={(e) => setPreco(e.target.value)}
              />
            </div>
          </div>

          {mensagem && <p className="mensagem-admin">{mensagem}</p>}

          <div className="admin-divisor"></div>

          {/* PROTEÍNAS DO DIA */}
          <div className="categoria-admin">
            <div className="categoria-titulo-linha">
              <h3>Proteínas do Dia</h3>
              <span className="categoria-contador">{opcoes.carne.length} selecionada(s)</span>
            </div>
            <p className="categoria-info">
              Selecione as opções de carne disponíveis para o dia:
            </p>

            {/* Chips de proteínas frequentes */}
            <div className="chips-grid">
              {PROTEINAS_SUGERIDAS.map((nome) => {
                const ativa = opcoes.carne.includes(nome)
                return (
                  <button
                    type="button"
                    key={nome}
                    className={`chip-btn ${ativa ? 'chip-btn-ativo' : ''}`}
                    onClick={() => alternarOpcao('carne', nome)}
                  >
                    {ativa ? <Check size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />}
                    <span>{nome}</span>
                  </button>
                )
              })}
            </div>

            {/* Campo para adicionar proteína personalizada */}
            <div className="adicionar-opcao">
              <input
                type="text"
                placeholder="Adicionar outra carne"
                value={novaOpcao.carne}
                onChange={(e) =>
                  setNovaOpcao({ ...novaOpcao, carne: e.target.value })
                }
                onKeyDown={(e) => e.key === 'Enter' && adicionarOpcao('carne')}
              />
              <button
                type="button"
                className="adicionar-btn"
                onClick={() => adicionarOpcao('carne')}
                title="Adicionar proteína"
                aria-label="Adicionar proteína"
              >
                <Plus size={18} aria-hidden="true" />
              </button>
            </div>

            {/* Lista de carnes ativas personalizadas */}
            {opcoes.carne.filter((c) => !PROTEINAS_SUGERIDAS.includes(c)).length > 0 && (
              <div className="lista-opcoes-extras">
                {opcoes.carne
                  .filter((c) => !PROTEINAS_SUGERIDAS.includes(c))
                  .map((opcao) => (
                    <div className="opcao-admin-extra" key={opcao}>
                      <Check size={13} aria-hidden="true" />
                      <span>{opcao}</span>
                      <button
                        type="button"
                        onClick={() => alternarOpcao('carne', opcao)}
                        aria-label={`Remover ${opcao}`}
                      >
                        <X size={13} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>

          <div className="admin-divisor"></div>

          {/* GUARNIÇÕES DO DIA */}
          <div className="categoria-admin">
            <div className="categoria-titulo-linha">
              <h3>Guarnições do Dia</h3>
              <span className="categoria-contador">{opcoes.guarnicao.length} selecionada(s)</span>
            </div>
            <p className="categoria-info">
              Toque para ativar ou desativar as opções do dia:
            </p>

            <div className="chips-grid">
              {GUARNICOES_FIXAS.map((nome) => {
                const ativa = opcoes.guarnicao.includes(nome)
                return (
                  <button
                    type="button"
                    key={nome}
                    className={`chip-btn ${ativa ? 'chip-btn-ativo' : ''}`}
                    onClick={() => alternarOpcao('guarnicao', nome)}
                  >
                    {ativa ? <Check size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />}
                    <span>{nome}</span>
                  </button>
                )
              })}
            </div>

            <div className="adicionar-opcao">
              <input
                type="text"
                placeholder="Adicionar outra guarnição"
                value={novaOpcao.guarnicao}
                onChange={(e) =>
                  setNovaOpcao({ ...novaOpcao, guarnicao: e.target.value })
                }
                onKeyDown={(e) => e.key === 'Enter' && adicionarOpcao('guarnicao')}
              />
              <button
                type="button"
                className="adicionar-btn"
                onClick={() => adicionarOpcao('guarnicao')}
                title="Adicionar guarnição"
                aria-label="Adicionar guarnição"
              >
                <Plus size={18} aria-hidden="true" />
              </button>
            </div>

            {opcoes.guarnicao.filter((g) => !GUARNICOES_FIXAS.includes(g)).length > 0 && (
              <div className="lista-opcoes-extras">
                {opcoes.guarnicao
                  .filter((g) => !GUARNICOES_FIXAS.includes(g))
                  .map((opcao) => (
                    <div className="opcao-admin-extra" key={opcao}>
                      <Check size={13} aria-hidden="true" />
                      <span>{opcao}</span>
                      <button
                        type="button"
                        onClick={() => alternarOpcao('guarnicao', opcao)}
                        aria-label={`Remover ${opcao}`}
                      >
                        <X size={13} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>

          <button
            type="button"
            className="salvar-cardapio-btn"
            onClick={salvarCardapio}
            disabled={salvando || consultando}
          >
            <span>{salvando ? 'SALVANDO...' : 'SALVAR E PUBLICAR CARDÁPIO'}</span>
            {!salvando && <ArrowRight size={17} aria-hidden="true" />}
          </button>

        </section>

      </main>

    </div>
  )
}

export default AdminCardapio
