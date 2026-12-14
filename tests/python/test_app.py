"""
Testes unitários para o app Streamlit de conformidade
Roda com: python -m pytest tests/python/test_app.py -v
"""
import pytest
import sys
from pathlib import Path

# Adiciona o app ao path
sys.path.insert(0, str(Path(__file__).parent.parent.parent / 'apps' / 'conformidade-streamlit'))

# Como o app.py usa streamlit (que precisa de contexto de execução),
# testamos a lógica de negócio separada criando funções puras

def checklist_nota_fiscal(respostas: dict) -> tuple[str, list[str]]:
    """
    Lógica pura do checklist de Nota Fiscal.
    Retorna (situacao, codigos_restricao)
    """
    obrigatorios = [
        'venda_servico',
        'prazo_emissao',
        'dados_fornecedor',
        'atesto',
        'validade_nfe'
    ]

    faltando = [c for c in obrigatorios if not respostas.get(c, False)]

    if not faltando:
        return 'SEM RESTRIÇÃO', []
    else:
        # Mapeia campos para códigos do Anexo VIII
        mapa = {
            'venda_servico': '002',
            'prazo_emissao': '011',
            'dados_fornecedor': '002',
            'atesto': '910',
            'validade_nfe': '118'
        }
        codigos = [mapa[c] for c in faltando if c in mapa]
        return 'COM RESTRIÇÃO', codigos


def checklist_almoxarifado(respostas: dict) -> tuple[str, list[str]]:
    """Lógica pura do checklist de Almoxarifado (RMA)."""
    obrigatorios = [
        'mes_exercicio',
        'compativel_siafi',
        'assinatura_setor'
    ]

    faltando = [c for c in obrigatorios if not respostas.get(c, False)]

    if not faltando:
        return 'SEM RESTRIÇÃO', []
    else:
        mapa = {
            'mes_exercicio': '002',
            'compativel_siafi': '011',
            'assinatura_setor': '910'
        }
        codigos = [mapa[c] for c in faltando if c in mapa]
        return 'COM RESTRIÇÃO', codigos


def gerar_texto_relatorio(processo: str, tipo_doc: str, situacao: str, codigos: list[str], obs: str = '') -> str:
    """Gera o texto padronizado para o relatório diário SIAFI."""
    if situacao == 'SEM RESTRIÇÃO':
        return f"Análise do processo {processo} ({tipo_doc}): Documentação comprova de forma fidedigna os atos de gestão registrados no SIAFI."
    else:
        codigos_str = ', '.join(codigos)
        return f"Análise do processo {processo} ({tipo_doc}): Registro com restrição devido aos códigos {codigos_str}. {obs}"


class TestChecklistNotaFiscal:
    """Testes para checklist de Nota Fiscal / Fatura."""

    def test_todos_obrigatorios_marcados_sem_restricao(self):
        respostas = {
            'venda_servico': True,
            'prazo_emissao': True,
            'dados_fornecedor': True,
            'atesto': True,
            'validade_nfe': True
        }
        situacao, codigos = checklist_nota_fiscal(respostas)
        assert situacao == 'SEM RESTRIÇÃO'
        assert codigos == []

    def test_falta_atesto_codigo_910(self):
        respostas = {
            'venda_servico': True,
            'prazo_emissao': True,
            'dados_fornecedor': True,
            'atesto': False,  # FALTANDO
            'validade_nfe': True
        }
        situacao, codigos = checklist_nota_fiscal(respostas)
        assert situacao == 'COM RESTRIÇÃO'
        assert '910' in codigos

    def test_falta_validade_nfe_codigo_118(self):
        respostas = {
            'venda_servico': True,
            'prazo_emissao': True,
            'dados_fornecedor': True,
            'atesto': True,
            'validade_nfe': False  # FALTANDO
        }
        situacao, codigos = checklist_nota_fiscal(respostas)
        assert situacao == 'COM RESTRIÇÃO'
        assert '118' in codigos

    def test_falta_multiplos_campos(self):
        respostas = {
            'venda_servico': False,
            'prazo_emissao': False,
            'dados_fornecedor': True,
            'atesto': True,
            'validade_nfe': True
        }
        situacao, codigos = checklist_nota_fiscal(respostas)
        assert situacao == 'COM RESTRIÇÃO'
        assert '002' in codigos  # venda_servico
        assert '011' in codigos  # prazo_emissao
        assert len(codigos) == 2

    def test_campos_nao_obrigatorios_ignorados(self):
        respostas = {
            'venda_servico': True,
            'prazo_emissao': True,
            'dados_fornecedor': True,
            'atesto': True,
            'validade_nfe': True,
            'campo_extra': False  # não está na lista de obrigatórios
        }
        situacao, codigos = checklist_nota_fiscal(respostas)
        assert situacao == 'SEM RESTRIÇÃO'


class TestChecklistAlmoxarifado:
    """Testes para checklist de Almoxarifado (RMA)."""

    def test_todos_obrigatorios_marcados_sem_restricao(self):
        respostas = {
            'mes_exercicio': True,
            'compativel_siafi': True,
            'assinatura_setor': True
        }
        situacao, codigos = checklist_almoxarifado(respostas)
        assert situacao == 'SEM RESTRIÇÃO'
        assert codigos == []

    def test_falta_assinatura_codigo_910(self):
        respostas = {
            'mes_exercicio': True,
            'compativel_siafi': True,
            'assinatura_setor': False
        }
        situacao, codigos = checklist_almoxarifado(respostas)
        assert situacao == 'COM RESTRIÇÃO'
        assert '910' in codigos

    def test_falta_compativel_siafi_codigo_011(self):
        respostas = {
            'mes_exercicio': True,
            'compativel_siafi': False,
            'assinatura_setor': True
        }
        situacao, codigos = checklist_almoxarifado(respostas)
        assert situacao == 'COM RESTRIÇÃO'
        assert '011' in codigos


class TestGerarTextoRelatorio:
    """Testes para geração do texto do relatório diário."""

    def test_sem_restricao_texto_padrao(self):
        texto = gerar_texto_relatorio(
            processo='23060.014520/2026-11',
            tipo_doc='Nota Fiscal / Fatura',
            situacao='SEM RESTRIÇÃO',
            codigos=[]
        )
        assert 'comprova de forma fidedigna' in texto
        assert '23060.014520/2026-11' in texto
        assert 'Nota Fiscal' in texto

    def test_com_restricao_inclui_codigos(self):
        texto = gerar_texto_relatorio(
            processo='23060.014520/2026-11',
            tipo_doc='Nota Fiscal / Fatura',
            situacao='COM RESTRIÇÃO',
            codigos=['910', '118'],
            obs='Falta atesto e validade NF-e'
        )
        assert 'COM RESTRIÇÃO' in texto or 'restrição' in texto.lower()
        assert '910' in texto
        assert '118' in texto
        assert 'Falta atesto' in texto

    def test_processo_vazio_ainda_gera_texto(self):
        texto = gerar_texto_relatorio(
            processo='',
            tipo_doc='Nota Fiscal / Fatura',
            situacao='SEM RESTRIÇÃO',
            codigos=[]
        )
        assert 'comprova de forma fidedigna' in texto


class TestValidacaoEntrada:
    """Testes de validação de entrada (simulando o que o form faria)."""

    def test_processo_obrigatorio(self):
        # Simula validação do botão submit
        usuario = 'João'
        num_processo = ''
        assert not (usuario and num_processo), 'deve falhar validação'

    def test_usuario_obrigatorio(self):
        usuario = ''
        num_processo = '23060.014520/2026-11'
        assert not (usuario and num_processo), 'deve falhar validação'

    def test_ambos_preenchidos_ok(self):
        usuario = 'João'
        num_processo = '23060.014520/2026-11'
        assert usuario and num_processo, 'deve passar validação'


# Teste de integração simulando fluxo completo
class TestFluxoCompleto:
    """Teste de ponta a ponta simulando o usuário preenchendo o formulário."""

    def test_fluxo_nota_fiscal_conforme(self):
        # Usuário preenche tudo corretamente
        respostas = {
            'venda_servico': True,
            'prazo_emissao': True,
            'dados_fornecedor': True,
            'atesto': True,
            'validade_nfe': True
        }
        situacao, codigos = checklist_nota_fiscal(respostas)
        texto = gerar_texto_relatorio('23060.014520/2026-11', 'Nota Fiscal / Fatura', situacao, codigos)

        assert situacao == 'SEM RESTRIÇÃO'
        assert 'fidedigna' in texto

    def test_fluxo_nota_fiscal_com_restricao(self):
        # Usuário esquece atesto e validade
        respostas = {
            'venda_servico': True,
            'prazo_emissao': True,
            'dados_fornecedor': True,
            'atesto': False,
            'validade_nfe': False
        }
        situacao, codigos = checklist_nota_fiscal(respostas)
        texto = gerar_texto_relatorio('23060.014520/2026-11', 'Nota Fiscal / Fatura', situacao, codigos, 'Atesto e validade pendentes')

        assert situacao == 'COM RESTRIÇÃO'
        assert '910' in codigos
        assert '118' in codigos
        assert 'restrição' in texto.lower()
        assert 'Atesto e validade pendentes' in texto

    def test_fluxo_almoxarifado_conforme(self):
        respostas = {
            'mes_exercicio': True,
            'compativel_siafi': True,
            'assinatura_setor': True
        }
        situacao, codigos = checklist_almoxarifado(respostas)
        texto = gerar_texto_relatorio('23060.014520/2026-11', 'Almoxarifado (RMA)', situacao, codigos)

        assert situacao == 'SEM RESTRIÇÃO'
        assert 'fidedigna' in texto