"""
Testes de integração para o CONFREG v3.
Estes testes validam a integração entre componentes.
"""

import subprocess
import json
import pytest
from pathlib import Path


class TestDockerIntegration:
    """Testes de integração com Docker."""

    @pytest.fixture
    def project_root(self):
        return Path(__file__).parent.parent

    def test_dockerfile_exists(self, project_root):
        """Verifica se Dockerfile existe."""
        dockerfile = project_root / "Dockerfile"
        assert dockerfile.exists(), "Dockerfile não encontrado"

    def test_docker_compose_exists(self, project_root):
        """Verifica se docker-compose.yml existe e é válido."""
        compose = project_root / "docker-compose.yml"
        assert compose.exists(), "docker-compose.yml não encontrado"

        # Valida YAML básico
        import yaml

        with open(compose, "r", encoding="utf-8") as f:
            config = yaml.safe_load(f)

        assert "services" in config
        assert "conformidade-sei" in config["services"]
        assert "conformidade-streamlit" in config["services"]

    def test_dockerfile_syntax(self, project_root):
        """Valida sintaxe básica do Dockerfile."""
        dockerfile = project_root / "Dockerfile"
        with open(dockerfile, "r", encoding="utf-8") as f:
            content = f.read()

        # Verifica instruções essenciais
        assert "FROM" in content
        assert "WORKDIR" in content
        assert "COPY" in content or "ADD" in content
        assert "EXPOSE" in content or "CMD" in content or "ENTRYPOINT" in content


class TestMkDocsIntegration:
    """Testes de integração com MkDocs (documentação)."""

    @pytest.fixture
    def project_root(self):
        return Path(__file__).parent.parent

    def test_mkdocs_config_exists(self, project_root):
        """Verifica se mkdocs.yml existe."""
        mkdocs = project_root / "mkdocs.yml"
        assert mkdocs.exists(), "mkdocs.yml não encontrado"

    def test_mkdocs_config_valid(self, project_root):
        """Valida configuração do MkDocs."""
        import yaml

        mkdocs = project_root / "mkdocs.yml"
        with open(mkdocs, "r", encoding="utf-8") as f:
            config = yaml.safe_load(f)

        assert "site_name" in config
        assert "nav" in config
        assert "theme" in config

    def test_docs_structure_for_mkdocs(self, project_root):
        """Verifica se estrutura de docs é compatível com MkDocs."""
        docs = project_root / "docs"
        assert docs.exists(), "Pasta docs não encontrada"

        # MkDocs espera pelo menos um index.md ou README.md
        index_files = list(docs.glob("index.md")) + list(docs.glob("README.md"))
        # Se não tiver, verifica se nav aponta para arquivos existentes
        if not index_files:
            import yaml

            mkdocs = project_root / "mkdocs.yml"
            with open(mkdocs, "r", encoding="utf-8") as f:
                config = yaml.safe_load(f)

            if "nav" in config:
                # Verifica se pelo menos um arquivo do nav existe
                nav_files = self._extract_nav_files(config["nav"])
                found = False
                for nav_file in nav_files:
                    if (docs / nav_file).exists():
                        found = True
                        break
                assert found, "Nenhum arquivo de navegação do MkDocs encontrado"


    def _extract_nav_files(self, nav):
        """Extrai nomes de arquivos da configuração nav do MkDocs."""
        files = []
        for item in nav:
            if isinstance(item, dict):
                for key, value in item.items():
                    if isinstance(value, str) and value.endswith(".md"):
                        files.append(value)
                    elif isinstance(value, list):
                        files.extend(self._extract_nav_files(value))
        return files


class TestCitationIntegration:
    """Testes de integração com citação acadêmica."""

    @pytest.fixture
    def project_root(self):
        return Path(__file__).parent.parent

    def test_citation_cff_exists(self, project_root):
        """Verifica se CITATION.cff existe."""
        citation = project_root / "CITATION.cff"
        assert citation.exists(), "CITATION.cff não encontrado"

    def test_citation_cff_valid(self, project_root):
        """Valida formato CITATION.cff (YAML)."""
        import yaml

        citation = project_root / "CITATION.cff"
        with open(citation, "r", encoding="utf-8") as f:
            config = yaml.safe_load(f)

        # Campos obrigatórios do CITATION.cff
        required_fields = [
            "cff-version",
            "message",
            "authors",
            "title",
            "version",
            "date-released",
            "repository",
            "license",
        ]

        for field in required_fields:
            assert field in config, f"Campo obrigatório ausente no CITATION.cff: {field}"

        # Verifica se autores têm estrutura correta
        assert len(config["authors"]) > 0
        for author in config["authors"]:
            assert "given-names" in author or "family-names" in author


class TestChangelogIntegration:
    """Testes de integração com CHANGELOG."""

    @pytest.fixture
    def project_root(self):
        return Path(__file__).parent.parent

    def test_changelog_exists(self, project_root):
        """Verifica se CHANGELOG.md existe."""
        changelog = project_root / "CHANGELOG.md"
        assert changelog.exists(), "CHANGELOG.md não encontrado"

    def test_changelog_has_versions(self, project_root):
        """Verifica se CHANGELOG tem versões documentadas."""
        changelog = project_root / "CHANGELOG.md"
        with open(changelog, "r", encoding="utf-8") as f:
            content = f.read()

        # Deve ter pelo menos v1, v2, v3
        assert "v1" in content.lower() or "1.0" in content
        assert "v2" in content.lower() or "2.0" in content
        assert "v3" in content.lower() or "3.0" in content


class TestLicenseIntegration:
    """Testes de integração com licença."""

    @pytest.fixture
    def project_root(self):
        return Path(__file__).parent.parent

    def test_license_exists(self, project_root):
        """Verifica se LICENSE existe."""
        license_file = project_root / "LICENSE"
        assert license_file.exists(), "LICENSE não encontrado"

    def test_license_is_mit(self, project_root):
        """Verifica se licença é MIT."""
        license_file = project_root / "LICENSE"
        with open(license_file, "r", encoding="utf-8") as f:
            content = f.read()

        assert "MIT" in content.upper() or "mit" in content.lower()


class TestGitIgnoreIntegration:
    """Testes de integração com .gitignore."""

    @pytest.fixture
    def project_root(self):
        return Path(__file__).parent.parent

    def test_gitignore_exists(self, project_root):
        """Verifica se .gitignore existe."""
        gitignore = project_root / ".gitignore"
        assert gitignore.exists(), ".gitignore não encontrado"

    def test_gitignore_has_exceptions(self, project_root):
        """Verifica se .gitignore tem exceções para dados de referência."""
        gitignore = project_root / ".gitignore"
        with open(gitignore, "r", encoding="utf-8") as f:
            content = f.read()

        # Exceções importantes
        exceptions = [
            "!dataset/planilhas/**",
            "!dataset/imagens/**",
            "!docs/manual-da-conformidade-2026/**",
            "!docs/nosconformes/**",
            "!notebooks/**/*.ipynb",
        ]

        for exc in exceptions:
            assert exc in content, f"Exceção ausente no .gitignore: {exc}"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])