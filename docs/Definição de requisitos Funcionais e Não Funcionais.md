### **Requisitos Funcionais (RF)**

**1\. Carregar planilha com informações no sistema** — RF01  
 Importação em massa de dados (provavelmente cadastro inicial de colaboradores/procedimentos) para migrar informações que hoje a clínica mantém manualmente.

**2\. Enviar relatório de procedimentos para cada colaborador (e-mail)** — RF02  
 Geração e envio automático de relatório individual por e-mail, usando o contato do profissional como possível campo de cadastro.

**3\. Calcular porcentagem de repasse para o colaborador que realizou o procedimento** — RF03 

Aplicar o percentual acordado (ex.: 70%/30% do exemplo do canal) sobre o valor do procedimento, respeitando o acordo individual de cada profissional.

**4\. Histórico de procedimentos total** — RF04  
 Consulta consolidada de todos os procedimentos realizados na clínica, sem filtro por colaborador.

**5\. Cadastro de colaboradores** — RF05  
Com nome, especialidade, serviços realizados e contato.

**6\. Registrar venda** — RF06  
 Registro do procedimento/pagamento realizado, alimentando o fechamento financeiro (ligado ao "Registro dos procedimentos e pagamentos" do escopo).

**7\. Histórico de procedimento por colaborador** — RF07  
 Mesma ideia do item 5, mas filtrado por profissional — permite conferência individual de repasses.

**8\. Informar lucro total da clínica** — RF08  
 Cálculo da parte que fica com a clínica após os repasses (a "parcela dos 30%" do exemplo, generalizada).

**9\. Informar débitos em procedimentos** — RF09  
 Provavelmente controle de valores pendentes/não pagos vinculados a procedimentos.

**10\. Cadastrar o procedimento vinculado ao colaborador** — RF10  
 Associação profissional × procedimento que ele está autorizado a realizar, exatamente o RN-02 do documento de visão.

### **Requisitos Não Funcionais (RNF)**

**1\. Autenticação do usuário** — RNF01 (Segurança)  
 Diferente dos demais, este item não descreve uma funcionalidade de negócio da clínica, mas sim uma **restrição de qualidade/segurança**: controlar quem pode acessar o sistema e proteger dados sensíveis (financeiros e de pacientes). É um requisito ligado a atributos de segurança e controle de acesso — mesmo que, na prática, exija uma tela de login (aspecto funcional de suporte).

