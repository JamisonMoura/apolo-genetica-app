# Homologação — gates de persistência e segurança (2026-12-14)

## Observações verificadas nesta execução

- Vercel: deployment `dpl_2eiCtfwmNJTFc9YVzFHdZyt2RZmp`, commit `9fb6b33cc3b3f5b90c9e116fb7caa47dab8bd7c6`, estado READY, target nulo (preview). Não é nova validação física nem prova de persistência compartilhada.
- Supabase: somente os dois projetos existentes, organização Cocomaster Clima, plano Free. Cotação de novo projeto retornou USD 0/mês. A tentativa de criar `Apolo Genética Homologação` foi recusada pelo limite de dois projetos gratuitos ativos. Nenhum projeto foi pausado, excluído ou atualizado de plano. Não foi criado banco de homologação.
- Produção: leitura SQL confirmou 13 perfis em `public.dna_profiles`; nenhum DML ou DDL executado. A tabela possui somente índice único da PK `cig` e índice de `updated_at`. Não há triggers não internos nessa tabela.
- As políticas atuais para `authenticated` permitem SELECT, INSERT, UPDATE e DELETE com condições `true` (conforme o comando). Os grants de tabela também incluem essas operações. Portanto, a validação na API Next.js não é uma garantia suficiente contra alterações diretas de um cliente autenticado; a ausência de uma restrição única para anilha normalizada também deixa o controle de concorrência dependente da implantação das proteções do banco. Não foi realizado teste invasivo na produção.

## Documentos prioritários

Consulta somente leitura recuperou os cinco registros atuais. Liza consta como amostra 098552, UN38 90/435. Apache: AF8356, anilha JCG 3.0 09/10 009. Beethoven: T4141, SORO 243 029 26 2000 4. Maytê: T4144, JCG 3.0 06/07 020. Ômega: T4200, JCG SP 3.0 12/13 108. Esses dados são valores atuais, não certificação documental desta execução.

A busca indexada localizou o certificado de Apache no PDF `Jocg2 2.pdf` (solicitação 11721) e referências a Beethoven (página 26) e Maytê (página 29) em HTML histórico. A abertura visual do PDF falhou; a tentativa de obter os bytes originais foi recusada por falta de caminho autorizado. A consulta de e-mail exigiu interação. Nenhuma divergência foi considerada comprovada apenas com o índice ou o HTML; nenhum registro foi alterado.

## Critérios de liberação ainda bloqueados

1. Banco persistente separado, sem credencial ou rota de escrita para produção; não interromper os dois projetos ativos para obter cota.
2. Demonstrar em ambiente isolado que acesso direto autenticado não pode contornar validação, auditoria, proibição de exclusão ou controle de colisões; revisar grants/RLS, funções restritas e restrições transacionais antes de qualquer migração em produção.
3. Validar sincronização entre sessões, corrida de inserções da mesma anilha e conflito de edição no banco realmente utilizado pelo preview. Teste em PostgreSQL descartável não substitui essa etapa.
4. Reabrir os originais prioritários, conciliar os 716 perfis, resolver colisões com evidência e executar validação em aparelhos físicos.

Produção não liberada. Nenhuma correção documental ou importação efetuada nesta execução.
