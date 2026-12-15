"""Regenerate internal/httpapi/contract.json from openapi.yaml.

Run after editing the API contract:  python backend/scripts/generate_contract.py
Then regenerate frontend types:      cd frontend && npm run api:types
Requires PyYAML (pip install pyyaml).
"""
import json
import pathlib

import yaml

backend = pathlib.Path(__file__).resolve().parent.parent
spec = yaml.safe_load((backend / 'openapi.yaml').read_text(encoding='utf-8'))
ops = []
for path, item in spec['paths'].items():
    for method, op in item.items():
        if not isinstance(op, dict) or 'operationId' not in op:
            continue
        params = []
        for p in op.get('parameters', []):
            if '$ref' in p:
                p = spec['components']['parameters'][p['$ref'].split('/')[-1]]
            params.append(p)
        request = op.get('requestBody', {}).get('content', {}).get('application/json', {}).get('schema')
        response = {k: v.get('content', {}).get('application/json', {}).get('schema') for k, v in op['responses'].items() if k.startswith(('2', '3'))}
        ops.append(dict(path=path, method=method.upper(), id=op['operationId'], security=op.get('security', spec.get('security', [])), parameters=params, request=request, responses=response))
(backend / 'internal/httpapi/contract.json').write_text(json.dumps(dict(components=spec['components'], operations=ops)))
print(f'contract.json: {len(ops)} operations')
