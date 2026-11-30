#!/usr/bin/env bash

set -Eeuo pipefail

# ==================================================
# CONFIGURAÇÃO
# ==================================================

TARGET="arthursteinerr"

SOURCES=(
    "arthurtorres"
    "Jose_carlos"
    "heitormuniz"
)

echo "=========================================="
echo "    SINCRONIZAÇÃO VETCARE"
echo "=========================================="

# ==================================================
# 1. VERIFICAÇÕES
# ==================================================

git rev-parse --is-inside-work-tree >/dev/null

if [[ -n "$(git status --porcelain)" ]]; then
    echo "ERRO: Existem alterações locais pendentes."
    git status --short
    exit 1
fi

if [[ -f "$(git rev-parse --git-path MERGE_HEAD)" ]] ||
   [[ -d "$(git rev-parse --git-path rebase-merge)" ]] ||
   [[ -d "$(git rev-parse --git-path rebase-apply)" ]]; then
    echo "ERRO: Existe um merge ou rebase em andamento."
    exit 1
fi

# ==================================================
# 2. ATUALIZAR REMOTO
# ==================================================

echo "[1/6] Atualizando referências..."

git fetch origin --prune

# ==================================================
# 3. VALIDAR BRANCHES
# ==================================================

echo "[2/6] Verificando branches..."

for BRANCH in "$TARGET" "${SOURCES[@]}"; do
    if ! git show-ref --verify --quiet \
        "refs/remotes/origin/$BRANCH"; then
        echo "ERRO: origin/$BRANCH não encontrada."
        exit 1
    fi
done

# ==================================================
# 4. ENTRAR NA BRANCH PRINCIPAL
# ==================================================

echo "[3/6] Selecionando $TARGET..."

git switch "$TARGET"

git pull --ff-only origin "$TARGET"

# Garantia: nunca integrar na branch errada.
if [[ "$(git branch --show-current)" != "$TARGET" ]]; then
    echo "ERRO: Branch de destino incorreta."
    exit 1
fi

# ==================================================
# 5. INTEGRAR AS TRÊS BRANCHES
# ==================================================

echo "[4/6] Integrando branches..."

for BRANCH in "${SOURCES[@]}"; do

    echo ""
    echo "Integrando origin/$BRANCH..."

    if git merge-base HEAD "origin/$BRANCH" >/dev/null 2>&1; then
        MERGE_ARGS=()
    else
        MERGE_ARGS=(--allow-unrelated-histories)
    fi

    if git merge --no-edit "${MERGE_ARGS[@]}" "origin/$BRANCH"; then
        echo "$BRANCH integrada sem conflitos."
    else
        echo "Tentando resolver conflitos de $BRANCH..."

        if [[ -z "$(git diff --name-only --diff-filter=U)" ]]; then
            echo "ERRO: Merge falhou sem conflitos de arquivos."
            exit 1
        fi

        while IFS= read -r -d '' FILE; do
            echo "Priorizando $BRANCH: $FILE"
            git checkout --theirs -- "$FILE"
            git add -- "$FILE"
        done < <(git diff --name-only --diff-filter=U -z)

        if [[ -n "$(git diff --name-only --diff-filter=U)" ]]; then
            echo "ERRO: Ainda existem conflitos."
            exit 1
        fi

        git commit --no-edit
        echo "Conflitos resolvidos."
    fi

    # Conferir novamente o destino.
    if [[ "$(git branch --show-current)" != "$TARGET" ]]; then
        echo "ERRO: O Git saiu da branch principal."
        exit 1
    fi

done

# ==================================================
# 6. ENVIAR PARA O GITHUB
# ==================================================

echo ""
echo "[5/6] Enviando para origin/$TARGET..."

git push origin "$TARGET"

# ==================================================
# 7. GARANTIR BRANCH FINAL
# ==================================================

echo ""
echo "[6/6] Confirmando branch final..."

git switch "$TARGET"

if [[ "$(git branch --show-current)" != "$TARGET" ]]; then
    echo "ERRO: Não foi possível permanecer na branch principal."
    exit 1
fi

echo ""
echo "=========================================="
echo " SINCRONIZAÇÃO CONCLUÍDA!"
echo "=========================================="

echo ""
echo "Branch atual:"
git branch --show-current

echo ""
echo "Status:"
git status

echo ""
echo "Você permaneceu na branch $TARGET!"

