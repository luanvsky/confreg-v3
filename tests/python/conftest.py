"""
Configuração do pytest para o projeto CONFREG
"""
import sys
from pathlib import Path

# Adiciona a raiz do projeto ao path para imports
RAIZ = Path(__file__).parent.parent.parent
sys.path.insert(0, str(RAIZ))
sys.path.insert(0, str(RAIZ / 'apps' / 'conformidade-streamlit'))

# Configurações do pytest
pytest_plugins = []

def pytest_configure(config):
    """Configuração global do pytest."""
    config.addinivalue_line(
        "markers", "unit: testes unitários rápidos"
    )
    config.addinivalue_line(
        "markers", "integration: testes de integração (mais lentos)"
    )
    config.addinivalue_line(
        "markers", "slow: testes que demoram mais de 10s"
    )

def pytest_collection_modifyitems(config, items):
    """Modifica itens coletados - adiciona marcadores automáticos."""
    for item in items:
        # Marca testes em tests/python/ como unit
        if "tests/python" in str(item.fspath):
            item.add_marker(pytest.mark.unit)
        # Marca testes em tests/node/ como unit (Node.js)
        if "tests/node" in str(item.fspath):
            item.add_marker(pytest.mark.unit)