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
def reject(value,schema):
    try:
        check(value,schema)
    except AssertionError:
        return
    raise AssertionError('unexpected fixture accepted')

if not __debug__:
    raise RuntimeError('checks require Python assertions')
for label in ['request','result']:
    for version in [1,2]:
        suffix='' if version==1 else '.v2'
        schema=json.loads((ROOT/f'contracts/production-{label}.v{version}.schema.json').read_text())
        value=json.loads((ROOT/f'contracts/examples/production-{label}{suffix}.json').read_text())
        check(value,schema)
        reject(dict(value,unexpected_client_price=1),schema)
        if version==2:
            for k,v in [('manifest_sha256','bad'),('frame_count',0),('fps',25),('schema_version',1)]:
                reject(dict(value,**{k:v}),schema)
            if label=='request':
                reject(dict(value,mode='full_motion'),schema)
                reject(dict(value,operation='plan'),schema)
print('PASS: v1 and v2 examples and negative probes. Conditional constraints need a full JSON Schema validator.')
