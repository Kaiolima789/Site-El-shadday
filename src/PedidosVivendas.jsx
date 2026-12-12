import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Printer,
  RefreshCw,
  Search,
  Truck,
  X
} from 'lucide-react'
import './PedidosVivendas.css'
import { rotuloPagamento } from './formasPagamento'
import { API_URL } from './config'
import AdminHeader from './AdminHeader'


function formatarHora(criadoEm) {
  if (!criadoEm) return ''
  const dataUtc = new Date(criadoEm.replace(' ', 'T') + 'Z')
  if (Number.isNaN(dataUtc.getTime())) return ''
  return dataUtc.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

function tempoDecorrido(criadoEm) {
  if (!criadoEm) return 'há 1 min'
  try {
    const agora = new Date()
    const dataUtc = new Date(criadoEm.replace(' ', 'T') + 'Z')
    const diffMs = agora - dataUtc
    const diffMin = Math.floor(diffMs / 60000)

    if (diffMin <= 1) return 'há 1 min'
    if (diffMin < 60) return `há ${diffMin} min`
    const diffHoras = Math.floor(diffMin / 60)
    if (diffHoras === 1) return 'há 1 hora'
    return `há ${diffHoras} horas`
  } catch {
    return 'recente'
  }
}

function dataLocalDoPedido(criadoEm) {
  if (!criadoEm) return ''
  // A API normaliza timestamps do PostgreSQL em UTC sem sufixo. Converter
  // antes de agrupar por dia evita esconder pedidos feitos perto da meia-noite.
  const valor = criadoEm.includes('T') ? criadoEm : `${criadoEm.replace(' ', 'T')}Z`
  const d = new Date(valor)
  if (Number.isNaN(d.getTime())) return ''
  const partes = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d)
  const valores = Object.fromEntries(partes.map(({ type, value }) => [type, value]))
  return `${valores.year}-${valores.month}-${valores.day}`
}

const CHAVE_DATA_PEDIDOS = 'admin_pedidos_data_selecionada'

function dataInicialPedidos() {
  // Ao abrir a tela, começar no dia atual para que pedidos novos não fiquem
  // escondidos por uma data antiga salva no navegador.
  return hojeLocal()
}

function hojeLocal() {
  const agora = new Date()
  const ano = agora.getFullYear()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

function formatarDataSelecionada(dataStr) {
  const [, mes, dia] = dataStr.split('-')
  if (dataStr === hojeLocal()) return `Hoje, ${dia}/${mes}`
  const ontem = new Date()
  ontem.setDate(ontem.getDate() - 1)
  const ontemStr = `${ontem.getFullYear()}-${String(ontem.getMonth() + 1).padStart(2, '0')}-${String(ontem.getDate()).padStart(2, '0')}`
  if (dataStr === ontemStr) return `Ontem, ${dia}/${mes}`
  return `${dia}/${mes}`
}

function mudarDia(dataStr, delta) {
  const [ano, mes, dia] = dataStr.split('-').map(Number)
  const data = new Date(ano, mes - 1, dia)
  data.setDate(data.getDate() + delta)
  const novoAno = data.getFullYear()
  const novoMes = String(data.getMonth() + 1).padStart(2, '0')
  const novoDia = String(data.getDate()).padStart(2, '0')
  return `${novoAno}-${novoMes}-${novoDia}`
}

function limparTexto(texto) {
  if (!texto) return ''
  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[—–]/g, '-')
    .replace(/[•·]/g, '-')
}

function normalizarStatus(status) {
  const statusNormalizado = String(status || '')
    .trim()
    .toLocaleLowerCase('pt-BR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s-]+/g, '_')

  const aliases = {
    aguardando_aprovacao: 'aguardando',
    pendente: 'aguardando',
    aprovado: 'aprovado',
    em_preparo: 'em_preparo',
    preparando: 'em_preparo',
    pronto: 'pronto',
    recusado: 'recusado'
  }

  return aliases[statusNormalizado] || statusNormalizado
}

function rotuloStatus(status) {
  const statusNormalizado = normalizarStatus(status)
  const rotulos = {
    aguardando: 'Aguardando Aprovação',
    aprovado: 'Aprovado',
    em_preparo: 'Em Preparo',
    pronto: 'Prontos / Entrega',
    recusado: 'Recusado'
  }
  return rotulos[statusNormalizado] || status
}

function formatarReais(valor) {
  return `R$ ${Number(valor || 0).toFixed(2).replace('.', ',')}`
}

function formatarTelefone(tel) {
  if (!tel) return ''
  const num = tel.replace(/\D/g, '')
  if (num.length === 11) {
    return `(${num.slice(0, 2)}) ${num.slice(2, 7)}-${num.slice(7)}`
  }
  if (num.length === 10) {
    return `(${num.slice(0, 2)}) ${num.slice(2, 6)}-${num.slice(6)}`
  }
  return tel
}

function ehClienteComum(pedido) {
  const origem = String(pedido.origem || '')
    .trim()
    .toLocaleLowerCase('pt-BR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s-]+/g, '_')

  return ['cliente_comum', 'cliente'].includes(origem)
}

function rotuloOrigem(pedido) {
  const rotulos = {
    cliente_comum: 'Cliente Comum',
    vivendas: 'Vivendas'
  }
  return rotulos[ehClienteComum(pedido) ? 'cliente_comum' : 'vivendas']
}

function textoCarne(pedido) {
  return pedido.carne || pedido.opcao_carne || ''
}

function listarMarmitas(pedido) {
  if (Array.isArray(pedido.marmitas) && pedido.marmitas.length) return pedido.marmitas
  try {
    const itens = JSON.parse(pedido.marmitas_json || '[]')
    if (Array.isArray(itens) && itens.length) return itens
  } catch {}
  return [{
    carne: textoCarne(pedido),
    guarnicao: pedido.guarnicao || '',
    refrigerante_sabor: pedido.refrigerante_sabor || '',
    refrigerante_tamanho: pedido.refrigerante_tamanho || '',
    agua_tipo: pedido.agua_tipo || ''
  }]
}

function textoBebidaMarmita(marmita) {
  const partes = []
  if (marmita.refrigerante_sabor) partes.push(marmita.refrigerante_sabor)
  if (marmita.agua_tipo) partes.push(marmita.agua_tipo)
  return partes.join(' + ')
}

function textoBebida(pedido) {
  const partes = []
  if (pedido.refrigerante_sabor) {
    const tamanho = pedido.refrigerante_tamanho ? ` - ${pedido.refrigerante_tamanho}` : ''
    partes.push(`${pedido.refrigerante_sabor}${tamanho}`)
  }
  if (pedido.agua_tipo) {
    partes.push(pedido.agua_tipo)
  }
  return partes.join(' + ')
}

function textoFaixaCobranca(pedido) {
  const total = Number(pedido.valor_cobrar !== undefined && pedido.valor_cobrar !== null ? pedido.valor_cobrar : pedido.preco || 0)
  const forma = pedido.forma_pagamento ? rotuloPagamento(pedido.forma_pagamento) : 'na entrega'

  if (!ehClienteComum(pedido) && total === 0) {
    return 'Total a cobrar: R$ 0,00 • Marmita coberta pelo convênio Vivendas'
  }

  let texto = `Total a cobrar: ${formatarReais(total)} • Pagamento na entrega: ${forma}`
  if (pedido.forma_pagamento === 'dinheiro' && pedido.troco_para) {
    const levar = Number(pedido.troco_para) - total
    if (levar > 0) {
      texto += ` (Troco para ${formatarReais(pedido.troco_para)} — levar ${formatarReais(levar)})`
    }
  }
  return texto
}

function PedidosVivendas({ voltar, irParaSite, authToken, logout }) {
  const [pedidos, setPedidos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [apiStatus, setApiStatus] = useState('checking')
  const [ultimaAtualizacao, setUltimaAtualizacao] = useState(null)
  const [filtro, setFiltro] = useState('aguardando')
  const [filtroOrigem, setFiltroOrigem] = useState('todos')
  const [busca, setBusca] = useState('')
  const [dataSelecionada, setDataSelecionada] = useState(dataInicialPedidos)
  const [proximoCursor, setProximoCursor] = useState('')
  const [temMais, setTemMais] = useState(false)
  const [carregandoMais, setCarregandoMais] = useState(false)
  const [acaoEmAndamentoId, setAcaoEmAndamentoId] = useState(null)
  const [confirmandoRecusaId, setConfirmandoRecusaId] = useState(null)
  const [notificacao, setNotificacao] = useState(null)
  const proximoCursorRef = useRef('')
  const historicoCarregadoRef = useRef(false)
  const pedidosConhecidosRef = useRef(null)
  const carregamentoPedidosRef = useRef(false)
  const contextoAudioRef = useRef(null)
  const alertaPendenteRef = useRef(false)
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

  const tocarAlertaNovoPedido = useCallback(() => {
    const contexto = contextoAudioRef.current
    if (!contexto || contexto.state !== 'running') {
      alertaPendenteRef.current = true
      return
    }

    const agora = contexto.currentTime
    ;[880, 660].forEach((frequencia, indice) => {
      const inicio = agora + indice * 0.22
      const oscilador = contexto.createOscillator()
      const volume = contexto.createGain()
      oscilador.type = 'sine'
      oscilador.frequency.value = frequencia
      volume.gain.setValueAtTime(0.0001, inicio)
      volume.gain.exponentialRampToValueAtTime(0.18, inicio + 0.025)
      volume.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.28)
      oscilador.connect(volume)
      volume.connect(contexto.destination)
      oscilador.start(inicio)
      oscilador.stop(inicio + 0.3)
    })

    if ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window) {
      const avisoFalado = new SpeechSynthesisUtterance('Pedido na tela')
      avisoFalado.lang = 'pt-BR'
      avisoFalado.rate = 1
      avisoFalado.pitch = 1
      avisoFalado.volume = 1
      window.speechSynthesis.speak(avisoFalado)
    }
  }, [])

  useEffect(() => {
    function liberarAudio() {
      try {
        const AudioContextNativo = window.AudioContext || window.webkitAudioContext
        if (!AudioContextNativo) return
        if (!contextoAudioRef.current) contextoAudioRef.current = new AudioContextNativo()
        const contexto = contextoAudioRef.current
        if (contexto.state === 'suspended') {
          contexto.resume().then(() => {
            if (alertaPendenteRef.current) {
              alertaPendenteRef.current = false
              tocarAlertaNovoPedido()
            }
          }).catch(() => {})
        } else if (alertaPendenteRef.current) {
          alertaPendenteRef.current = false
          tocarAlertaNovoPedido()
        }
      } catch {}
    }

    window.addEventListener('pointerdown', liberarAudio)
    window.addEventListener('keydown', liberarAudio)
    return () => {
      window.removeEventListener('pointerdown', liberarAudio)
      window.removeEventListener('keydown', liberarAudio)
      contextoAudioRef.current?.close()
      contextoAudioRef.current = null
    }
  }, [tocarAlertaNovoPedido])

  useEffect(() => {
    try { window.localStorage.setItem(CHAVE_DATA_PEDIDOS, dataSelecionada) } catch {}
  }, [dataSelecionada])

  const requisicaoAdmin = useCallback(async (url, opcoes = {}) => {
    const resposta = await fetch(url, {
      ...opcoes,
      headers: { ...opcoes.headers, Authorization: `Bearer ${authToken}` }
    })
    if (resposta.status === 401) logout?.()
    return resposta
  }, [authToken, logout])

  const carregarPedidos = useCallback(async (mostrarErro = true, cursor = '', carregarMais = false) => {
    if (carregamentoPedidosRef.current) return
    carregamentoPedidosRef.current = true
    try {
      const parametroCursor = cursor ? `&beforeId=${encodeURIComponent(cursor)}` : ''
      const resposta = await requisicaoAdmin(`${API_URL}/pedidos?limit=100${parametroCursor}`)
      if (!resposta.ok) throw new Error('Erro ao buscar pedidos')
      const dados = await resposta.json()
      if (!Array.isArray(dados)) throw new Error('Resposta inválida ao buscar pedidos')

      const conhecidos = pedidosConhecidosRef.current
      if (conhecidos) {
        const atuais = new Map(dados.map((pedido) => [String(pedido.id), normalizarStatus(pedido.status)]))
        const entrouEmAguardando = dados.some((pedido) => {
          if (normalizarStatus(pedido.status) !== 'aguardando') return false
          const id = String(pedido.id)
          return !conhecidos.has(id) || conhecidos.get(id) !== 'aguardando'
        })
        if (entrouEmAguardando) tocarAlertaNovoPedido()
        pedidosConhecidosRef.current = atuais
      } else {
        // A primeira consulta estabelece a referência sem tocar para pedidos antigos.
        pedidosConhecidosRef.current = new Map(dados.map((pedido) => [String(pedido.id), normalizarStatus(pedido.status)]))
      }

      setApiStatus('online')
      setUltimaAtualizacao(new Date())
      if (carregarMais) historicoCarregadoRef.current = true
      setPedidos((atuais) => {
        const idsPagina = new Set(dados.map((pedido) => pedido.id))
        return carregarMais
          ? [...atuais, ...dados.filter((pedido) => !atuais.some((atual) => atual.id === pedido.id))]
          : [...dados, ...atuais.filter((pedido) => !idsPagina.has(pedido.id))]
      })
      if (carregarMais || !historicoCarregadoRef.current) {
        const ultimoId = dados[dados.length - 1]?.id
        const novoCursor = resposta.headers.get('X-Next-Cursor') || (ultimoId ? String(ultimoId) : '')
        proximoCursorRef.current = novoCursor
        setProximoCursor(novoCursor)
        setTemMais(resposta.headers.get('X-Has-More') === 'true')
      }
    } catch (erro) {
      console.error(erro)
      setApiStatus('offline')
      if (mostrarErro) mostrarNotificacao('Não foi possível carregar os pedidos.', 'erro')
    } finally {
      carregamentoPedidosRef.current = false
      setCarregando(false)
      setCarregandoMais(false)
    }
  }, [mostrarNotificacao, requisicaoAdmin, tocarAlertaNovoPedido])

  useEffect(() => {
    carregarPedidos()
    const intervalo = setInterval(() => {
      if (document.visibilityState === 'hidden') return
      carregarPedidos(false)
    }, 15000)
    return () => clearInterval(intervalo)
  }, [carregarPedidos])

  async function aprovarPedido(pedido) {
    if (acaoEmAndamentoId === pedido.id) return
    setAcaoEmAndamentoId(pedido.id)
    setConfirmandoRecusaId(null)
    try {
      const resposta = await requisicaoAdmin(
        `${API_URL}/pedidos/${pedido.id}/aprovar`,
        { method: 'PUT' }
      )
      const dados = await resposta.json()
      if (!resposta.ok) {
        mostrarNotificacao(dados.erro || 'Erro ao aprovar pedido.', 'erro')
        return
      }
      imprimirPedido({ ...pedido, status: 'em_preparo' })
      setPedidos((atuais) => atuais.map((item) =>
        item.id === pedido.id ? { ...item, status: 'em_preparo' } : item
      ))
      setFiltro('em_preparo')
      mostrarNotificacao(`Pedido #${pedido.id} aprovado e enviado para preparo.`)
      carregarPedidos(false)
    } catch (erro) {
      console.error(erro)
      mostrarNotificacao('Não foi possível conectar com o servidor.', 'erro')
    } finally {
      setAcaoEmAndamentoId(null)
    }
  }

  async function recusarPedido(id) {
    if (acaoEmAndamentoId === id) return
    setAcaoEmAndamentoId(id)
    try {
      const resposta = await requisicaoAdmin(
        `${API_URL}/pedidos/${id}/recusar`,
        { method: 'PUT' }
      )
      const dados = await resposta.json()
      if (!resposta.ok) {
        mostrarNotificacao(dados.erro || 'Erro ao recusar pedido.', 'erro')
        return
      }
      setConfirmandoRecusaId(null)
      mostrarNotificacao(`Pedido #${id} recusado.`)
      carregarPedidos(false)
    } catch (erro) {
      console.error(erro)
      mostrarNotificacao('Não foi possível conectar com o servidor.', 'erro')
    } finally {
      setAcaoEmAndamentoId(null)
    }
  }

  async function marcarEmPreparo(id) {
    if (acaoEmAndamentoId === id) return
    setAcaoEmAndamentoId(id)
    try {
      const resposta = await requisicaoAdmin(
        `${API_URL}/pedidos/${id}/preparo`,
        { method: 'PUT' }
      )
      const dados = await resposta.json()
      if (!resposta.ok) {
        mostrarNotificacao(dados.erro || 'Erro ao atualizar status.', 'erro')
        return
      }
      mostrarNotificacao(`Pedido #${id} movido para preparo.`)
      carregarPedidos(false)
    } catch (erro) {
      console.error(erro)
      mostrarNotificacao('Não foi possível conectar com o servidor.', 'erro')
    } finally {
      setAcaoEmAndamentoId(null)
    }
  }

  async function marcarPronto(id) {
    if (acaoEmAndamentoId === id) return
    setAcaoEmAndamentoId(id)
    try {
      const resposta = await requisicaoAdmin(
        `${API_URL}/pedidos/${id}/pronto`,
        { method: 'PUT' }
      )
      const dados = await resposta.json()
      if (!resposta.ok) {
        mostrarNotificacao(dados.erro || 'Erro ao atualizar status.', 'erro')
        return
      }
      mostrarNotificacao(`Pedido #${id} marcado como pronto para entrega.`)
      carregarPedidos(false)
    } catch (erro) {
      console.error(erro)
      mostrarNotificacao('Não foi possível conectar com o servidor.', 'erro')
    } finally {
      setAcaoEmAndamentoId(null)
    }
  }

  function imprimirPedido(pedido) {
    const larguraJanela = Math.min(820, window.screen.availWidth || 820)
    const alturaJanela = Math.min(720, window.screen.availHeight || 720)
    const baseEsquerda = typeof window.screenLeft === 'number' ? window.screenLeft : (window.screen.availLeft || 0)
    const baseTopo = typeof window.screenTop === 'number' ? window.screenTop : (window.screen.availTop || 0)
    const areaLargura = window.outerWidth || window.screen.availWidth || larguraJanela
    const areaAltura = window.outerHeight || window.screen.availHeight || alturaJanela
    const esquerda = Math.max(0, Math.round(baseEsquerda + (areaLargura - larguraJanela) / 2))
    const topo = Math.max(0, Math.round(baseTopo + (areaAltura - alturaJanela) / 2))

    const janela = window.open(
      '',
      '_blank',
      `width=${larguraJanela},height=${alturaJanela},left=${esquerda},top=${topo},resizable=yes,scrollbars=yes`
    )
    if (!janela) {
      alert('O navegador bloqueou a janela da comanda. Permita pop-ups para este site e tente novamente.')
      return
    }

    const carne = textoCarne(pedido)
    const bebida = textoBebida(pedido)
    const marmitasDoPedido = listarMarmitas(pedido)
    const total = Number(pedido.valor_cobrar !== undefined && pedido.valor_cobrar !== null ? pedido.valor_cobrar : pedido.preco || 0)

    janela.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8" />
          <title>Comanda #${pedido.id}</title>
          <style>
  @page {
    size: 80mm auto;
    margin: 0;
  }
  @media print {
    html, body {
      width: 72mm !important;
      max-width: 72mm !important;
      margin: 0 auto !important;
      padding: 0 !important;
    }
    .acao-imprimir {
      display: none !important;
    }
  }
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }
  body {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 13px;
    line-height: 1.35;
    color: #000;
    background: #fff;
    width: 72mm;
    max-width: 72mm;
    margin: 0 auto;
    padding: 3mm 1mm;
  }
  .cabecalho {
    text-align: center;
    margin-bottom: 6px;
    width: 100%;
  }
  .titulo {
    font-size: 16px;
    font-weight: 900;
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
  .subtitulo {
    font-size: 13px;
    font-weight: bold;
    margin-top: 2px;
  }
  .origem {
    font-size: 12px;
    font-weight: 900;
    margin-top: 3px;
    text-transform: uppercase;
  }
  .divisor {
    border-top: 1.5px dashed #000;
    width: 100%;
    margin: 6px 0;
  }
  .item-linha {
    font-size: 13px;
    margin: 3px 0;
    word-break: break-word;
    text-align: left;
  }
  .total {
    font-weight: 900;
    font-size: 15px;
    text-align: center;
    margin-top: 6px;
  }
  .rodape {
    text-align: center;
    font-size: 11px;
    margin-top: 8px;
    padding-bottom: 4mm;
  }
          </style>
        </head>
        <body>
          <div class="cabecalho">
            <div class="titulo">EL SHADDAY RESTAURANTE</div>
            <div class="subtitulo">Pedido #${pedido.id} - ${formatarHora(pedido.criado_em)}</div>
            <div class="origem">${limparTexto(rotuloOrigem(pedido).toUpperCase())}</div>
          </div>

          <div class="divisor"></div>

          <div class="item-linha"><strong>Cliente:</strong> ${limparTexto(pedido.nome)}</div>
          <div class="item-linha"><strong>Telefone:</strong> ${formatarTelefone(pedido.telefone) || '-'}</div>
          ${ehClienteComum(pedido) && pedido.tipo_entrega === 'entrega' ? `<div class="item-linha"><strong>Endereco:</strong> ${limparTexto(pedido.endereco)}</div>` : ''}
          ${ehClienteComum(pedido) && pedido.tipo_entrega === 'retirada' ? `<div class="item-linha"><strong>Entrega:</strong> Retirada no local</div>` : ''}
          ${!ehClienteComum(pedido) ? `<div class="item-linha"><strong>Loja:</strong> ${limparTexto(pedido.loja)} - <strong>Codigo:</strong>${limparTexto(pedido.codigo_vivendas)}</div>` : ''}

          <div class="divisor"></div>

          <div class="item-linha"><strong>ITENS:</strong></div>
          ${ehClienteComum(pedido) ? marmitasDoPedido.map((marmita, indice) => `<div class="item-linha"><strong>Marmita ${indice + 1}</strong></div>${marmita.carne ? `<div class="item-linha">- Proteina: ${limparTexto(marmita.carne)}</div>` : ''}${marmita.guarnicao ? `<div class="item-linha">- Guarnicoes: ${limparTexto(marmita.guarnicao)}</div>` : ''}${marmita.observacao ? `<div class="item-linha">- Obs.: ${limparTexto(marmita.observacao)}</div>` : ''}${textoBebidaMarmita(marmita) ? `<div class="item-linha">- Bebida: ${limparTexto(textoBebidaMarmita(marmita))}</div>` : ''}`).join('') : `${carne ? `<div class="item-linha">- Proteina: ${limparTexto(carne)}</div>` : ''}${pedido.guarnicao ? `<div class="item-linha">- Guarnicoes: ${limparTexto(pedido.guarnicao)}</div>` : ''}${bebida ? `<div class="item-linha">- Bebida: ${limparTexto(bebida)}</div>` : ''}`}
          ${pedido.observacao ? `<div class="item-linha">- Obs: ${limparTexto(pedido.observacao)}</div>` : ''}

          <div class="divisor"></div>

          <div class="total">TOTAL A PAGAR: ${formatarReais(total)}</div>
          ${pedido.forma_pagamento ? `<div class="item-linha">Pagamento: ${limparTexto(rotuloPagamento(pedido.forma_pagamento))}</div>` : ''}

          <div class="divisor"></div>
          <div class="rodape">${new Date().toLocaleString('pt-BR')}</div>
          <button class="acao-imprimir" onclick="window.print()">Imprimir agora</button>
        </body>
      </html>
    `)

    janela.document.close()
    setTimeout(() => {
      if (janela.closed) return
      try {
        janela.focus()
        janela.print()
      } catch (erro) {
        console.error('Não foi possível abrir a impressão da comanda:', erro)
        alert('Não foi possível abrir a impressão. Tente permitir pop-ups para este site.')
      }
    }, 700)
  }

  const termoBusca = busca.trim().toLowerCase()

  const pedidosDoDia = pedidos.filter((pedido) => dataLocalDoPedido(pedido.criado_em) === dataSelecionada)
  const pedidosDoDiaFiltradosPorBuscaEOrigem = pedidosDoDia.filter((pedido) => {
    if (filtroOrigem === 'comum' && !ehClienteComum(pedido)) return false
    if (filtroOrigem === 'vivendas' && ehClienteComum(pedido)) return false
    if (!termoBusca) return true

    const campos = [
      `#${pedido.id}`,
      String(pedido.id),
      pedido.nome,
      pedido.telefone,
      pedido.endereco,
      pedido.loja,
      pedido.codigo_vivendas,
      pedido.codigo
    ]
    return campos.some((campo) => String(campo || '').toLowerCase().includes(termoBusca))
  })

  const pedidosFiltrados = pedidosDoDiaFiltradosPorBuscaEOrigem.filter((pedido) => {
    const status = normalizarStatus(pedido.status)
    if (filtro === 'aguardando') return status === 'aguardando'
    if (filtro === 'em_preparo') return status === 'em_preparo' || status === 'aprovado'
    return status === filtro
  })

  const contagem = {
    aguardando: pedidosDoDiaFiltradosPorBuscaEOrigem.filter((p) => normalizarStatus(p.status) === 'aguardando').length,
    em_preparo: pedidosDoDiaFiltradosPorBuscaEOrigem.filter((p) => ['em_preparo', 'aprovado'].includes(normalizarStatus(p.status))).length,
    pronto: pedidosDoDiaFiltradosPorBuscaEOrigem.filter((p) => normalizarStatus(p.status) === 'pronto').length,
    recusado: pedidosDoDiaFiltradosPorBuscaEOrigem.filter((p) => normalizarStatus(p.status) === 'recusado').length
  }

  const aguardandoOutrasDatas = pedidos.filter(
    (p) => dataLocalDoPedido(p.criado_em) !== dataSelecionada && normalizarStatus(p.status) === 'aguardando'
  )
  const dataOutroAguardando = aguardandoOutrasDatas[0] ? dataLocalDoPedido(aguardandoOutrasDatas[0].criado_em) : ''

  const pedidosAtivosDoDia = pedidosDoDia.filter((p) => normalizarStatus(p.status) !== 'recusado')
  const totalMarmitasDia = pedidosAtivosDoDia.reduce(
    (acc, p) => acc + (Number(p.quantidade_marmitas) || listarMarmitas(p).length || 1),
    0
  )
  const faturamentoDia = pedidosAtivosDoDia.reduce(
    (acc, p) => acc + Number(p.valor_cobrar !== undefined && p.valor_cobrar !== null ? p.valor_cobrar : p.preco || 0),
    0
  )

  return (
    <div className="pedidos-vivendas-page">

      <AdminHeader
        authToken={authToken}
        logout={logout}
        onIrSite={irParaSite}
        apiStatus={apiStatus}
        ultimaAtualizacao={ultimaAtualizacao}
        onNotificar={mostrarNotificacao}
      />

      {/* ABAS CENTRAIS (GERENCIAR CARDÁPIO | PEDIDOS RECEBIDOS) */}
      <div className="admin-abas-nav">
        <button type="button" className="admin-aba-btn" onClick={voltar}>
          Gerenciar Cardápio
        </button>

        <button type="button" className="admin-aba-btn admin-aba-ativa">
          Pedidos Recebidos
          {contagem.aguardando > 0 && (
            <span className="admin-aba-contador">{contagem.aguardando}</span>
          )}
        </button>
      </div>

      <main className="pedidos-vivendas-conteudo">

        {notificacao && (
          <div className={`admin-toast admin-toast-${notificacao.tipo}`} role="status">
            <span>{notificacao.texto}</span>
            <button type="button" onClick={() => setNotificacao(null)} aria-label="Fechar aviso">
              <X size={14} />
            </button>
          </div>
        )}

        {aguardandoOutrasDatas.length > 0 && (
          <div className="pedidos-alerta-outra-data" role="status">
            <div className="pedidos-alerta-texto">
              <AlertCircle size={16} aria-hidden="true" />
              <span>
                Há {aguardandoOutrasDatas.length} pedido(s) aguardando aprovação em{' '}
                <strong>{formatarDataSelecionada(dataOutroAguardando)}</strong>.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setDataSelecionada(dataOutroAguardando)
                setFiltro('aguardando')
              }}
            >
              Ver agora
            </button>
          </div>
        )}

        {/* RESUMO DO DIA */}
        <section className="pedidos-resumo-grid" aria-label="Resumo do dia">
          <div className="resumo-kpi-card">
            <span className="resumo-kpi-label">Pedidos válidos no dia</span>
            <strong className="resumo-kpi-valor">{pedidosAtivosDoDia.length}</strong>
          </div>
          <div className="resumo-kpi-card">
            <span className="resumo-kpi-label">Marmitas do dia</span>
            <strong className="resumo-kpi-valor">{totalMarmitasDia}</strong>
          </div>
          <div className="resumo-kpi-card">
            <span className="resumo-kpi-label">Aguardando agora</span>
            <strong className="resumo-kpi-valor">{contagem.aguardando}</strong>
          </div>
          <div className="resumo-kpi-card">
            <span className="resumo-kpi-label">Total a cobrar no dia</span>
            <strong className="resumo-kpi-valor">{formatarReais(faturamentoDia)}</strong>
          </div>
        </section>

        {/* BARRA DE BUSCA E ORIGEM */}
        <div className="pedidos-pesquisa-barra">
          <div className="pedidos-busca-input-wrap">
            <Search size={16} className="pedidos-busca-icone" aria-hidden="true" />
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por #pedido, cliente, telefone, loja ou código..."
              aria-label="Buscar pedidos"
            />
            {busca && (
              <button
                type="button"
                className="pedidos-busca-limpar"
                onClick={() => setBusca('')}
                aria-label="Limpar busca"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="pedidos-origem-pills" role="group" aria-label="Filtrar por origem">
            <button
              type="button"
              className={`origem-pill ${filtroOrigem === 'todos' ? 'origem-pill-ativa' : ''}`}
              onClick={() => setFiltroOrigem('todos')}
            >
              Todos
            </button>
            <button
              type="button"
              className={`origem-pill ${filtroOrigem === 'comum' ? 'origem-pill-ativa' : ''}`}
              onClick={() => setFiltroOrigem('comum')}
            >
              Cliente Comum
            </button>
            <button
              type="button"
              className={`origem-pill ${filtroOrigem === 'vivendas' ? 'origem-pill-ativa' : ''}`}
              onClick={() => setFiltroOrigem('vivendas')}
            >
              Vivendas
            </button>
          </div>
        </div>

        {/* BARRA DE FILTROS */}
        <div className="pedidos-filtro-barra">
          <div className="pedidos-dia-nav">
            <span className="pedidos-dia-label">
              <label className="pedidos-calendario-picker" title="Escolher data">
                <Calendar size={14} aria-hidden="true" />
                <input
                  type="date"
                  value={dataSelecionada}
                  onChange={(evento) => {
                    if (evento.target.value) setDataSelecionada(evento.target.value)
                  }}
                  aria-label="Escolher data dos pedidos"
                />
              </label>
              {formatarDataSelecionada(dataSelecionada)}
            </span>
            <button
              type="button"
              onClick={() => setDataSelecionada((d) => mudarDia(d, -1))}
              title="Dia anterior"
              aria-label="Dia anterior"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => setDataSelecionada((d) => mudarDia(d, 1))}
              title="Próximo dia"
              aria-label="Próximo dia"
            >
              <ChevronRight size={16} />
            </button>
            {dataSelecionada !== hojeLocal() && (
              <button type="button" className="pedidos-hoje-btn" onClick={() => setDataSelecionada(hojeLocal())}>
                Hoje
              </button>
            )}
          </div>

          <div className="pedidos-abas">
            <button
              type="button"
              className={`aba-btn ${filtro === 'aguardando' ? 'aba-ativa' : ''}`}
              onClick={() => setFiltro('aguardando')}
            >
              Aguardando ({contagem.aguardando})
            </button>

            <button
              type="button"
              className={`aba-btn ${filtro === 'em_preparo' ? 'aba-ativa' : ''}`}
              onClick={() => setFiltro('em_preparo')}
            >
              Em Preparo ({contagem.em_preparo})
            </button>

            <button
              type="button"
              className={`aba-btn ${filtro === 'pronto' ? 'aba-ativa' : ''}`}
              onClick={() => setFiltro('pronto')}
            >
              Prontos / Entrega ({contagem.pronto})
            </button>

            <button
              type="button"
              className={`aba-btn ${filtro === 'recusado' ? 'aba-ativa' : ''}`}
              onClick={() => setFiltro('recusado')}
            >
              Recusados ({contagem.recusado})
            </button>
          </div>

          <button
            type="button"
            className="atualizar-btn"
            onClick={() => carregarPedidos(true)}
            title="Atualizar lista de pedidos"
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>Atualizar</span>
          </button>
        </div>

        {carregando && <p className="pedido-vazio-card">Carregando pedidos...</p>}

        {!carregando && pedidosFiltrados.length === 0 && (
          <div className="pedido-vazio-card">
            <h3>Nenhum pedido encontrado</h3>
            <p>
              {busca || filtroOrigem !== 'todos'
                ? 'Nenhum pedido corresponde aos filtros aplicados nesta data.'
                : `Não há pedidos com status "${rotuloStatus(filtro)}" para esta data.`}
            </p>
          </div>
        )}

        {/* CARDS DE PEDIDO */}
        <div className="pedidos-grid">
          {pedidosFiltrados.map((pedido) => {
            const carne = ehClienteComum(pedido) ? '' : textoCarne(pedido)
            const bebida = textoBebida(pedido)
            const status = normalizarStatus(pedido.status)
            const telLimpo = pedido.telefone ? pedido.telefone.replace(/\D/g, '') : ''
            const ocupado = acaoEmAndamentoId === pedido.id
            const confirmandoRecusa = confirmandoRecusaId === pedido.id

            return (
              <div className="pedido-card" key={pedido.id}>

                {/* TOPO: TÍTULO COM TEMPO DECORRIDO E BADGES */}
                <div className="pedido-card-cabecalho">
                  <div className="pedido-titulo-linha">
                    Pedido #{pedido.id} • {formatarHora(pedido.criado_em)} ({tempoDecorrido(pedido.criado_em)})
                  </div>

                  <div className="pedido-tags-linha">
                    <span className={`badge-status-${status}`}>
                      {rotuloStatus(status)}
                    </span>

                    <span className={`badge-origem-${ehClienteComum(pedido) ? 'comum' : 'vivendas'}`}>
                      {rotuloOrigem(pedido)}
                    </span>
                  </div>
                </div>

                {/* CAIXA CREME DO CLIENTE */}
                <div className="pedido-cliente-caixa">
                  <div className="cliente-topo-linha">
                    <span className="cliente-dados-linha">
                      Cliente: <strong>{pedido.nome}</strong>
                    </span>

                    {telLimpo && (
                      <a
                        href={`https://wa.me/55${telLimpo}?text=${encodeURIComponent(
                          `Olá, ${pedido.nome}! Estamos com seu pedido #${pedido.id} no Restaurante El Shadday.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-whatsapp-figma"
                      >
                        <MessageCircle size={14} aria-hidden="true" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                  </div>

                  <div className="cliente-telefone-linha">
                    Telefone: {telLimpo ? formatarTelefone(pedido.telefone) : 'Não informado'}
                  </div>

                  <div className="cliente-endereco-linha">
                    {ehClienteComum(pedido) ? (
                      <span>
                        Endereço: {pedido.tipo_entrega === 'entrega' ? pedido.endereco || 'Entrega' : 'Retirada no local'}
                      </span>
                    ) : (
                      <span>
                        Loja: {pedido.loja || '-'} • Código: {pedido.codigo_vivendas || pedido.codigo || '-'}
                      </span>
                    )}
                  </div>
                </div>

                {/* DETALHES DA MARMITA */}
                <div className="pedido-detalhes-bloco">
                  <span className="detalhes-titulo">DETALHES DA MARMITA</span>
                  {ehClienteComum(pedido) ? listarMarmitas(pedido).map((marmita, indice) => (
                    <div className="pedido-item-marmita" key={`pedido-${pedido.id}-marmita-${indice}`}>
                      <strong>Marmita {indice + 1}</strong>
                      {marmita.carne && <p>Proteína: {marmita.carne}</p>}
                      {marmita.guarnicao && <p>Guarnições: {marmita.guarnicao}</p>}
                      {marmita.observacao && <p><strong>Obs. da marmita:</strong> {marmita.observacao}</p>}
                      {textoBebidaMarmita(marmita) && <p>Bebida: {textoBebidaMarmita(marmita)}</p>}
                    </div>
                  )) : <>
                    {carne && <p>Proteína: {carne}</p>}
                    {pedido.guarnicao && <p>Guarnições: {pedido.guarnicao}</p>}
                    {bebida && <p>Bebida: {bebida}</p>}
                  </>}
                  {pedido.observacao && <p>Observação: {pedido.observacao}</p>}
                </div>

                {/* FAIXA AZUL DE COBRANÇA */}
                <div className="pedido-cobranca-faixa">
                  {textoFaixaCobranca(pedido)}
                </div>

                {/* BOTÕES DE AÇÃO NA BASE */}
                <div className="pedido-acoes-botoes">
                  {status === 'aguardando' && (
                    <>
                      <button
                        type="button"
                        className="btn-aprovar-figma"
                        disabled={ocupado}
                        onClick={() => aprovarPedido(pedido)}
                      >
                        <Check size={16} aria-hidden="true" />
                        <span>{ocupado ? 'Aprovando...' : 'Aprovar Pedido'}</span>
                      </button>

                      {confirmandoRecusa ? (
                        <div className="recusa-confirmacao-grupo">
                          <button
                            type="button"
                            className="btn-recusar-confirmar"
                            disabled={ocupado}
                            onClick={() => recusarPedido(pedido.id)}
                          >
                            <X size={15} aria-hidden="true" />
                            <span>{ocupado ? 'Recusando...' : 'Confirmar recusa'}</span>
                          </button>
                          <button
                            type="button"
                            className="btn-recusar-cancelar"
                            disabled={ocupado}
                            onClick={() => setConfirmandoRecusaId(null)}
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="btn-recusar-figma"
                          disabled={ocupado}
                          onClick={() => setConfirmandoRecusaId(pedido.id)}
                        >
                          <X size={16} aria-hidden="true" />
                          <span>Recusar</span>
                        </button>
                      )}
                    </>
                  )}

                  {status === 'aprovado' && (
                    <button
                      type="button"
                      className="btn-preparo-figma"
                      disabled={ocupado}
                      onClick={() => marcarEmPreparo(pedido.id)}
                    >
                      <ChefHat size={16} aria-hidden="true" />
                      <span>{ocupado ? 'Atualizando...' : 'Iniciar Preparo'}</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  )}

                  {status === 'em_preparo' && (
                    <button
                      type="button"
                      className="btn-pronto-figma"
                      disabled={ocupado}
                      onClick={() => marcarPronto(pedido.id)}
                    >
                      <Truck size={16} aria-hidden="true" />
                      <span>{ocupado ? 'Atualizando...' : 'Pronto / Saiu para Entrega'}</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn-imprimir-figma"
                    onClick={() => imprimirPedido(pedido)}
                  >
                    <Printer size={16} aria-hidden="true" />
                    <span>Imprimir comanda</span>
                  </button>
                </div>

              </div>
            )
          })}
        </div>

        {temMais && (
          <div className="carregar-mais-wrap">
            <button
              type="button"
              className="btn-imprimir-figma"
              disabled={carregandoMais}
              onClick={() => {
                setCarregandoMais(true)
                carregarPedidos(false, proximoCursor, true)
              }}
            >
              {carregandoMais ? 'Carregando...' : 'Carregar mais pedidos'}
            </button>
          </div>
        )}

      </main>

    </div>
  )
}

export default PedidosVivendas
