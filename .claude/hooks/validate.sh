#!/bin/bash
# Validator script for Node.js/TypeScript projects
# Edit the commands below to match your project's setup

set -e  # Exit on first error

echo "========================================="
echo "RUNNING VALIDATORS"
echo "========================================="

# Check if package.json exists
if [ ! -f "package.json" ]; then
    echo "WARNING: No package.json found. Skipping npm-based validations."
    exit 0
fi

# 1. Run unit tests
echo ""
echo "RUNNING: Unit tests"
echo "-----------------------------------------"
if npm run test --if-present 2>/dev/null; then
    echo "✓ Tests passed"
else
    echo "✗ Tests failed"
    exit 1
fi

# 2. Run linter
echo ""
echo "RUNNING: Lint"
echo "-----------------------------------------"
if npm run lint --if-present 2>/dev/null; then
    echo "✓ Lint passed"
else
    echo "✗ Lint failed"
    exit 1
fi

# 3. Run typecheck
echo ""
echo "RUNNING: TypeScript typecheck"
echo "-----------------------------------------"
if npm run typecheck --if-present 2>/dev/null || npx tsc --noEmit 2>/dev/null; then
    echo "✓ Typecheck passed"
else
    echo "✗ Typecheck failed"
    exit 1
fi

echo ""
echo "========================================="
echo "ALL VALIDATORS PASSED ✓"
echo "========================================="
exit 0
