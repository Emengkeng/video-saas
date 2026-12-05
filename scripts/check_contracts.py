"""Small offline check of the draft schemas and fixtures, not full JSON Schema validation.
T03 must install a standards-compliant validator for actual API messages.
"""
from pathlib import Path
import json,re
ROOT=Path(__file__).resolve().parents[1]
def check(value,schema):
    if 'const' in schema:assert value==schema['const']
    if 'enum' in schema:assert value in schema['enum']
    kind=schema.get('type')
    if kind=='object':
        assert isinstance(value,dict)
        assert set(schema.get('required',[]))<=set(value)
        if schema.get('additionalProperties') is False:assert set(value)<=set(schema['properties'])
        for k,v in value.items():check(v,schema['properties'][k])
    elif kind=='array':
        assert isinstance(value,list)
        for v in value:check(v,schema['items'])
    elif kind=='integer':
        assert type(value) is int
        if 'minimum' in schema:assert value>=schema['minimum']
    elif kind=='string':
        assert isinstance(value,str)
        assert len(value)>=schema.get('minLength',0)
        assert len(value)<=schema.get('maxLength',10**9)
        if 'pattern' in schema:assert re.fullmatch(schema['pattern'],value)
for label in ['request','result']:
    schema=json.loads((ROOT/f'contracts/production-{label}.v1.schema.json').read_text())
    value=json.loads((ROOT/f'contracts/examples/production-{label}.json').read_text())
    check(value,schema)
    bad=dict(value,unexpected_client_price=1)
    try:check(bad,schema)
    except AssertionError:pass
    else:raise AssertionError('unknown field accepted')
print('PASS: both draft fixtures and unknown-field rejection. This is not a production JSON Schema validator.')
