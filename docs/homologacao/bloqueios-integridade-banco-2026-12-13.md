# Bloqueios de integridade — 13/12/2026

Auditoria somente leitura, sem alterações em produção. Projeto rxetfbsvnyzdcyuzhmfi: 13 perfis DNA e nenhuma branch de desenvolvimento.

## Constatações verificadas

- pg_indexes: dna_profiles_pkey (unicidade somente do campo cig literal) e dna_profiles_updated_at_idx. Não há índice de unicidade para amostra, sufixo de anilha ou CIG normalizado.
- pg_trigger: nenhum trigger não interno em public.dna_profiles.
- pg_policies: SELECT, INSERT, UPDATE e DELETE para authenticated, com condições true nas operações aplicáveis. O bloqueio DELETE na API não é equivalente ao bloqueio no PostgREST. A permissão efetiva ainda depende de grants e do contexto de autenticação; não foi tentada nenhuma mutação em produção.
- app/api/dna-profiles/route.ts consulta os perfis antes de inserir. Duas requisições simultâneas com CIGs diferentes e mesma amostra/anilha podem ambas passar pela consulta antes do INSERT. A chave primária só protege o CIG literal. Os testes de concorrência do workflow 49100754907 passaram, mas não comprovam a unicidade no PostgreSQL real.
- app/cig-validation.ts exige seis dígitos contíguos finais. Dos 13 registros atuais, cinco legados (APACHE, BEETHOVEN, LIZA, MAYTE, OMEGA) têm formato diferente. Remover todos os caracteres não numéricos e concatenar os seis últimos dígitos não é evidência de identidade; não aplicar automaticamente. Os outros oito têm sufixo literal de seis dígitos. Nenhum CIG/amostra foi alterado.
- Jocg2 2.pdf: amostras AF8356 (p.173), T4141 (p.26), T4144 (p.29), T4200 (p.74) localizadas por texto. Nova tentativa de renderizar imagens falhou por ausência de caminho autorizado para bytes originais. Nenhuma nova homologação visual.

## Proposta de integridade (não aplicada)

Testar em projeto separado primeiro. O SQL abaixo é candidato, não migração autorizada para produção. Requer inventário de colisões, verificação da regra de normalização e de todos os consumidores. Índice parcial de anilha só cobre formato moderno; perfis legados permanecem em quarentena para vinculação automática. Não criar equivalência nominal nem descartar perfis conflitantes.

```sql
-- Pré-checagem somente leitura: qualquer resultado impede criar o índice correspondente.
SELECT lower(btrim(cig)) AS chave, count(*) FROM public.dna_profiles
GROUP BY 1 HAVING count(*) > 1;

SELECT upper(btrim(data->>'sample')) AS chave, count(*) FROM public.dna_profiles
WHERE nullif(btrim(data->>'sample'), '') IS NOT NULL
GROUP BY 1 HAVING count(*) > 1;

SELECT substring(btrim(data->>'ring') from '[0-9]{6}$') AS chave, count(*)
FROM public.dna_profiles WHERE btrim(data->>'ring') ~ '[0-9]{6}$'
GROUP BY 1 HAVING count(*) > 1;

-- Candidato EXCLUSIVAMENTE para instância isolada com dados sintéticos.
BEGIN;
CREATE UNIQUE INDEX dna_profiles_cig_normalized_uq ON public.dna_profiles (lower(btrim(cig)));
CREATE UNIQUE INDEX dna_profiles_sample_normalized_uq ON public.dna_profiles (upper(btrim(data->>'sample')))
WHERE nullif(btrim(data->>'sample'), '') IS NOT NULL;
CREATE UNIQUE INDEX dna_profiles_ring_suffix_uq ON public.dna_profiles ((substring(btrim(data->>'ring') from '[0-9]{6}$')))
WHERE btrim(data->>'ring') ~ '[0-9]{6}$';
COMMIT;
```

Testar duas conexões reais com CIGs distintos e mesma amostra, CIGs distintos e mesmo sufixo, e CIGs que diferem somente por caixa/espaços: exatamente uma inserção deve vencer e a outra receber SQLSTATE 23505/HTTP 409. Também testar amostras diferentes, valores ausentes, formatos legados, rollback e leitura posterior. O acesso direto por authenticated exige revisão de grants/policies, autorização por usuário e caminho de correção auditada antes de alterar permissões; não revogar permissões em produção nesta etapa.

## Preview

Deployment dpl_D7C5hbp2pw8KCbnGHUqEv372ukpc, commit 36e2cc8b61fbeb20798dadcbd33b4b55087a9ca7, target null, READY. Abertura autenticada HTTP 200 e GET /api/dna-profiles HTTP 403 com mensagem de isolamento. A interface usa dados locais de ensaio no navegador. Isso não comprova banco persistente separado, testes em aparelhos físicos nem isolamento de todos os caminhos de escrita. Workflow 49100754907: build, dependency-candidate, concurrency, browser, unit, dependencies com sucesso. Não publicar produção antes de fechar os bloqueios.
