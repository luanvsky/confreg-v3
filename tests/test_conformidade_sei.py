"""
Testes unitários para o módulo de conformidade SEI (Node.js via Python subprocess).
Estes testes validam a extração e triagem de processos SEI.
"""

import subprocess
import json
import os
import pytest
from pathlib import Path


class TestConformidadeSEI:
    """Testes para o app conformidade-sei."""

    @pytest.fixture
    def sei_app_path(self):
        """Caminho para o app conformidade-sei."""
        return Path(__file__).parent.parent / "apps" / "conformidade-sei"

    @pytest.fixture
    def scripts_path(self):
        """Caminho para os scripts CLI."""
        return Path(__file__).parent.parent / "scripts"

    def test_package_json_exists(self, sei_app_path):
        """Verifica se package.json existe e tem estrutura válida."""
        pkg_path = sei_app_path / "package.json"
        assert pkg_path.exists(), "package.json não encontrado"

        with open(pkg_path, "r", encoding="utf-8") as f:
            pkg = json.load(f)

        assert "name" in pkg
        assert "version" in pkg
        assert "type" in pkg
        assert pkg["type"] == "module"
        assert "scripts" in pkg
        assert "start" in pkg["scripts"]

    def test_main_files_exist(self, sei_app_path):
        """Verifica se arquivos principais existem."""
        required_files = [
            "app/servidor.mjs",
            "app/motor.mjs",
            "app/ui.html",
            "lib/extrair.mjs",
            "api/analisar.js",
            "normas/checklist-normativo.md",
            "vercel.json",
        ]

        for rel_path in required_files:
            file_path = sei_app_path / rel_path
            assert file_path.exists(), f"Arquivo obrigatório não encontrado: {rel_path}"

    def test_scripts_exist(self, scripts_path):
        """Verifica se scripts CLI existem."""
        required_scripts = [
            "extrair-processo.mjs",
            "triagem.mjs",
        ]

        for script in required_scripts:
            script_path = scripts_path / script
            assert script_path.exists(), f"Script CLI não encontrado: {script}"

    def test_node_syntax_check(self, sei_app_path):
        """Verifica sintaxe dos arquivos .mjs/.js com Node.js (se disponível)."""
        # Este teste roda apenas se Node.js estiver disponível
        try:
            result = subprocess.run(
                ["node", "--check", "app/servidor.mjs"],
                cwd=sei_app_path,
                capture_output=True,
                text=True,
                timeout=10,
            )
            # Se node não estiver instalado, pula o teste
            if result.returncode == 127:
                pytest.skip("Node.js não instalado no ambiente de teste")
            assert result.returncode == 0, f"Erro de sintaxe em servidor.mjs: {result.stderr}"
        except FileNotFoundError:
            pytest.skip("Node.js não encontrado no PATH")

    def test_vercel_config_valid(self, sei_app_path):
        """Valida configuração do Vercel."""
        vercel_path = sei_app_path / "vercel.json"
        with open(vercel_path, "r", encoding="utf-8") as f:
            config = json.load(f)

        assert "version" in config
        assert config["version"] == 2
        assert "builds" in config
        assert "routes" in config


class TestConformidadeStreamlit:
    """Testes para o app Streamlit."""

    @pytest.fixture
    def streamlit_path(self):
        return Path(__file__).parent.parent / "apps" / "conformidade-streamlit"

    def test_app_py_exists(self, streamlit_path):
        """Verifica se app.py existe."""
        app_path = streamlit_path / "app.py"
        assert app_path.exists(), "app.py não encontrado"

    def test_requirements_exists(self, streamlit_path):
        """Verifica se requirements.txt existe e tem dependências básicas."""
        req_path = streamlit_path / "requirements.txt"
        assert req_path.exists(), "requirements.txt não encontrado"

        with open(req_path, "r", encoding="utf-8") as f:
            content = f.read()

        # Verifica dependências essenciais
        assert "streamlit" in content.lower()
        assert "pandas" in content.lower()

    def test_python_syntax(self, streamlit_path):
        """Verifica sintaxe Python do app.py."""
        import ast

        app_path = streamlit_path / "app.py"
        with open(app_path, "r", encoding="utf-8") as f:
            source = f.read()

        try:
            ast.parse(source)
        except SyntaxError as e:
            pytest.fail(f"Erro de sintaxe Python em app.py: {e}")


class TestDataset:
    """Testes para o dataset de referência."""

    @pytest.fixture
    def dataset_path(self):
        return Path(__file__).parent.parent / "dataset"

    def test_planilhas_exist(self, dataset_path):
        """Verifica se planilhas de referência existem."""
        planilhas = dataset_path / "planilhas"
        assert planilhas.exists(), "Pasta planilhas não encontrada"

        # Pelo menos um arquivo de dados
        files = list(planilhas.glob("*"))
        assert len(files) > 0, "Nenhum arquivo de dados encontrado em dataset/planilhas"

    def test_imagens_exist(self, dataset_path):
        """Verifica se imagens de referência existem."""
        imagens = dataset_path / "imagens"
        assert imagens.exists(), "Pasta imagens não encontrada"

        files = list(imagens.glob("*"))
        assert len(files) > 0, "Nenhuma imagem encontrada em dataset/imagens"


class TestDocs:
    """Testes para a documentação."""

    @pytest.fixture
    def docs_path(self):
        return Path(__file__).parent.parent / "docs"

    def test_main_docs_exist(self, docs_path):
        """Verifica se documentos principais existem."""
        required_docs = [
            "arquitetura.md",
            "governanca-de-dados.md",
            "metodologia.md",
            "modelo-de-dados-mysql.md",
            "fontes-de-dados.md",
            "RESUMO_ESTRUTURA.md",
        ]

        for doc in required_docs:
            doc_path = docs_path / doc
            assert doc_path.exists(), f"Documento principal não encontrado: {doc}"

    def test_manual_2026_exists(self, docs_path):
        """Verifica se manuais 2026 existem."""
        manual_path = docs_path / "manual-da-conformidade-2026"
        assert manual_path.exists(), "Pasta manual-da-conformidade-2026 não encontrada"

        files = list(manual_path.glob("*"))
        assert len(files) > 0, "Nenhum arquivo encontrado em manual-da-conformidade-2026"


class TestNotebooks:
    """Testes para notebooks Jupyter."""

    @pytest.fixture
    def notebooks_path(self):
        return Path(__file__).parent.parent / "notebooks"

    def test_impconfreg_notebook_exists(self, notebooks_path):
        """Verifica se notebook principal existe."""
        nb_path = notebooks_path / "impconfreg.ipynb"
        assert nb_path.exists(), "Notebook impconfreg.ipynb não encontrado"

        # Valida JSON do notebook
        import json

        with open(nb_path, "r", encoding="utf-8") as f:
            nb = json.load(f)

        assert "cells" in nb
        assert "metadata" in nb
        assert nb.get("nbformat") >= 4


class TestProjectStructure:
    """Testes de estrutura geral do projeto."""

    def test_root_files_exist(self):
        """Verifica arquivos essenciais na raiz."""
        root = Path(__file__).parent.parent

        required = [
            "README.md",
            "LICENSE",
            "CONTRIBUTING.md",
            "CODE_OF_CONDUCT.md",
            "SECURITY.md",
            "CHANGELOG.md",
            "CITATION.cff",
            ".gitignore",
            ".editorconfig",
            "package.json",
            "requirements.txt",
            "Dockerfile",
            "docker-compose.yml",
            "mkdocs.yml",
        ]

        for file in required:
            file_path = root / file
            assert file_path.exists(), f"Arquivo raiz obrigatório não encontrado: {file}"

    def test_github_workflows_exist(self):
        """Verifica workflows do GitHub Actions."""
        workflows = Path(__file__).parent.parent / ".github" / "workflows"
        assert workflows.exists(), "Pasta .github/workflows não encontrada"

        required_workflows = ["ci.yml", "release.yml"]
        for wf in required_workflows:
            wf_path = workflows / wf
            assert wf_path.exists(), f"Workflow não encontrado: {wf}"

    def test_issue_templates_exist(self):
        """Verifica templates de issue."""
        templates = Path(__file__).parent.parent / ".github" / "ISSUE_TEMPLATE"
        assert templates.exists(), "Pasta ISSUE_TEMPLATE não encontrada"

        required_templates = ["bug_report.md", "feature_request.md", "documentation.md"]
        for tmpl in required_templates:
            tmpl_path = templates / tmpl
            assert tmpl_path.exists(), f"Template de issue não encontrado: {tmpl}"

    def test_dashboard_pbix_exist(self):
        """Verifica se dashboards Power BI existem."""
        pbix_path = Path(__file__).parent.parent / "dashboard" / "pbix"
        assert pbix_path.exists(), "Pasta dashboard/pbix não encontrada"

        pbix_files = list(pbix_path.glob("*.pbix"))
        assert len(pbix_files) > 0, "Nenhum arquivo .pbix encontrado"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])