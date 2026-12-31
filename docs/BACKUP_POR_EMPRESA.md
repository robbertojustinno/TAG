# Backup e restauração por empresa

Requisito comercial e técnico para os planos Essencial e Profissional do TagCheck V2.

## Painel da empresa

- Em **Administração → Backup e restauração**, o administrador da empresa pode gerar um arquivo e baixá-lo para guarda local. Exibir a data, o escopo da cópia e o histórico de operações.
- A cópia contém os dados operacionais da empresa, com inventário explícito de coleções e anexos cobertos. Dimensionar e validar a cobertura de instrumentos, estrutura de unidades e equipamentos, calibrações, manutenção e anexos antes de publicar a oferta.
- Oferecer o envio de um arquivo para validação. Mostrar empresa de origem, data, versão, totais por coleção, conflitos e impacto antes de oferecer a restauração.
- A execução exige confirmação explícita e cópia de segurança do estado atual para reversão. Se falhar, a transação deve preservar o estado anterior. Registrar o resultado no histórico.

## Isolamento e integridade

- Resolver a empresa pela sessão validada em cada requisição. A restauração rejeita arquivos de outra empresa e valida todas as referências a unidades e ativos.
- Definir versão do formato, verificação de integridade e limites de tamanho antes da leitura e descompactação. Tratar o arquivo recebido como dados não confiáveis.
- Credenciais, hashes de senha, tokens de sessão, chaves de integração e dados de cobrança ficam fora da cópia operacional.
- Exportação e restauração exigem permissão de administrador da empresa. A restauração deve ser auditável e impedir gravações concorrentes que tornem o resultado inconsistente.
- A cópia local da empresa complementa a recuperação da infraestrutura mantida pela ROVIX.

## Critérios de liberação

Verificar exportação e restauração completas em homologação com duas empresas fictícias. Testar arquivo de outra empresa, corrupção, versão incompatível, referências inválidas, falha no meio da operação e concorrência. Conferir a equivalência dos dados e anexos restaurados e a preservação dos dados da segunda empresa. A função só entra no checkout após validação na versão publicada.
