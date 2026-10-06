import 'dotenv/config';
import {
  FormaPagamento,
  Funcao,
  PrismaClient,
  StatusPagamento,
  StatusRepasse,
  TipoPaciente,
} from '@prisma/client';
import { compare, hash } from 'bcrypt';

const prisma = new PrismaClient();

const SENHA_TESTE = 'teste@123';

const source = {
  "usuario": [
    {
      "_id": "U01",
      "nome": "Administrador Geral",
      "email": "admin@integrare.com.br",
      "senha_hash": "$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36eDQGzp4v29E7y5.18hQ.G",
      "salt": "$2b$10$EixZaYVK1fsbw1ZfbX3OXe",
      "funcoes": "[\"ADMIN\"]",
      "ativo": true,
      "criado_em": "2026-09-01T08:00:00Z"
    },
    {
      "_id": "U02",
      "nome": "Atendente Padrão",
      "email": "atendente@integrare.com.br",
      "senha_hash": "$2b$10$N9qo8uLOickgx2ZgcY4PZeQbXyo07q47fERH0q5w30F8z6.29iR.H",
      "salt": "$2b$10$N9qo8uLOickgx2ZgcY4PZe",
      "funcoes": "[\"ATENDENTE\"]",
      "ativo": true,
      "criado_em": "2026-09-01T08:30:00Z"
    },
    {
      "_id": "U03",
      "nome": "Lucas Recepção",
      "email": "lucas@integrare.com.br",
      "senha_hash": "$2b$10$O0rp9vMPjdlhy3ahdZ5QafRcYzp18r58gFSI1r6x41G9a7.30jS.I",
      "salt": "$2b$10$O0rp9vMPjdlhy3ahdZ5Qaf",
      "funcoes": "[\"ATENDENTE\"]",
      "ativo": true,
      "criado_em": "2026-09-02T08:00:00Z"
    },
    {
      "_id": "U04",
      "nome": "Fernanda Recepção",
      "email": "fernanda@integrare.com.br",
      "senha_hash": "$2b$10$P1sq0wNQkemiz4biea6RbgSdZaq29s69hGTJ2s7y52H0b8.41kT.J",
      "salt": "$2b$10$P1sq0wNQkemiz4biea6Rbg",
      "funcoes": "[\"ATENDENTE\"]",
      "ativo": true,
      "criado_em": "2026-09-02T08:15:00Z"
    },
    {
      "_id": "U05",
      "nome": "Inativo Recepção",
      "email": "inativo.atendente@gmail.com",
      "senha_hash": "$2b$10$Q2tr1xORlfnja5cjfb7SchTeAbr30t70iHUK3t8z63I1c9.52lU.K",
      "salt": "$2b$10$Q2tr1xORlfnja5cjfb7Sch",
      "funcoes": "[\"ATENDENTE\"]",
      "ativo": false,
      "criado_em": "2026-09-03T09:00:00Z"
    },
    {
      "_id": "U06",
      "nome": "Carla Recepção",
      "email": "carla@integrare.com.br",
      "senha_hash": "$2b$10$R3us2yPSmgokb6dkgc8TdiUfBcs41u81jIVL4u9a74J2d0.63mV.L",
      "salt": "$2b$10$R3us2yPSmgokb6dkgc8Tdi",
      "funcoes": "[\"ATENDENTE\"]",
      "ativo": true,
      "criado_em": "2026-09-03T09:30:00Z"
    },
    {
      "_id": "U07",
      "nome": "Segundo Administrador",
      "email": "admin2@integrare.com.br",
      "senha_hash": "$2b$10$S4vt3zQTnhplc7elhd9UejVgCdt52v92kJWM5v0b85K3e1.74nW.M",
      "salt": "$2b$10$S4vt3zQTnhplc7elhd9Uej",
      "funcoes": "[\"ADMIN\"]",
      "ativo": true,
      "criado_em": "2026-09-04T10:00:00Z"
    },
    {
      "_id": "U08",
      "nome": "Inativo Administrador",
      "email": "inativo.admin@integrare.com",
      "senha_hash": "$2b$10$T5wu4aRUoiqmd8fmie0VfkWhDeu63w03lKXN6w1c96L4f2.85oX.N",
      "salt": "$2b$10$T5wu4aRUoiqmd8fmie0Vfk",
      "funcoes": "[\"ADMIN\"]",
      "ativo": false,
      "criado_em": "2026-09-05T11:00:00Z"
    },
    {
      "_id": "U09",
      "nome": "Patricia Recepção",
      "email": "patricia@integrare.com",
      "senha_hash": "$2b$10$U6xv5bSVpjrne9gnjf1WglXiEfv74x14mLYO7x2d07M5g3.96pY.O",
      "salt": "$2b$10$U6xv5bSVpjrne9gnjf1Wgl",
      "funcoes": "[\"ATENDENTE\"]",
      "ativo": true,
      "criado_em": "2026-09-05T11:30:00Z"
    },
    {
      "_id": "U10",
      "nome": "Everton Recepção",
      "email": "everton@integrare.com",
      "senha_hash": "$2b$10$V7yw6cTWqksfo0hokg2XhmYjFgw85y25nMZP8y3e18N6h4.07qZ.P",
      "salt": "$2b$10$V7yw6cTWqksfo0hokg2Xhm",
      "funcoes": "[\"ATENDENTE\"]",
      "ativo": true,
      "criado_em": "2026-09-06T14:00:00Z"
    }
  ],
  "profissional": [
    {
      "_id": "PROF01",
      "nome": "Dra. Juliana",
      "email": "juliana@clinica.com",
      "cro": "CRO-CE 10201",
      "especialidade": "Ortodontia",
      "ativo": true,
      "criado_em": "2026-09-01T09:00:00Z"
    },
    {
      "_id": "PROF02",
      "nome": "Dr. Marcelo Fontes",
      "email": "marcelo@clinica.com",
      "cro": "CRO-CE 10202",
      "especialidade": "Endodontia",
      "ativo": true,
      "criado_em": "2026-09-01T09:15:00Z"
    },
    {
      "_id": "PROF03",
      "nome": "Dra. Camila Nogueira",
      "email": "camila@clinica.com",
      "cro": "CRO-CE 10203",
      "especialidade": "Periodontia",
      "ativo": true,
      "criado_em": "2026-09-01T09:30:00Z"
    },
    {
      "_id": "PROF04",
      "nome": "Dr. Tiago Meireles",
      "email": "tiago@clinica.com",
      "cro": "CRO-CE 10204",
      "especialidade": "Implantodontia",
      "ativo": true,
      "criado_em": "2026-09-02T10:00:00Z"
    },
    {
      "_id": "PROF05",
      "nome": "Dra. Renata Alencar",
      "email": "renata@clinica.com",
      "cro": "CRO-CE 10205",
      "especialidade": "Clínica Geral",
      "ativo": true,
      "criado_em": "2026-09-02T10:30:00Z"
    },
    {
      "_id": "PROF06",
      "nome": "Dr. André Vasconcelos",
      "email": "andre@clinica.com",
      "cro": "CRO-CE 10206",
      "especialidade": "Cirurgia Bucomaxilo",
      "ativo": true,
      "criado_em": "2026-09-03T11:00:00Z"
    },
    {
      "_id": "PROF07",
      "nome": "Dra. Bianca Ribeiro",
      "email": "bianca@clinica.com",
      "cro": "CRO-CE 10207",
      "especialidade": "Odontopediatria",
      "ativo": true,
      "criado_em": "2026-09-03T11:30:00Z"
    },
    {
      "_id": "PROF08",
      "nome": "Dr. Paulo Henrique",
      "email": "paulo@clinica.com",
      "cro": "CRO-CE 10208",
      "especialidade": "Prótese Dentária",
      "ativo": true,
      "criado_em": "2026-09-04T14:00:00Z"
    },
    {
      "_id": "PROF09",
      "nome": "Dra. Sofia Martins",
      "email": "sofia@clinica.com",
      "cro": "CRO-CE 10209",
      "especialidade": "Harmonização Orofacial",
      "ativo": true,
      "criado_em": "2026-09-04T14:30:00Z"
    },
    {
      "_id": "PROF10",
      "nome": "Dr. Fernando Inativo",
      "email": "fernando@clinica.com",
      "cro": "CRO-CE 10210",
      "especialidade": "Clínica Geral",
      "ativo": false,
      "criado_em": "2026-09-05T15:00:00Z"
    }
  ],
  "dadosBancarios": [
    {
      "profissional_id": "PROF01",
      "banco": "Banco do Brasil",
      "agencia": "1234-5",
      "conta": "56789-0",
      "pix": "juliana@clinica.com"
    },
    {
      "profissional_id": "PROF02",
      "banco": "Bradesco",
      "agencia": "2345-6",
      "conta": "67890-1",
      "pix": 12345678901
    },
    {
      "profissional_id": "PROF03",
      "banco": "Itaú",
      "agencia": "3456-7",
      "conta": "78901-2",
      "pix": "(88) 99101-0003"
    },
    {
      "profissional_id": "PROF04",
      "banco": "Caixa Econômica",
      "agencia": "4567-8",
      "conta": "89012-3",
      "pix": "tiago@clinica.com"
    },
    {
      "profissional_id": "PROF05",
      "banco": "Santander",
      "agencia": "5678-9",
      "conta": "90123-4",
      "pix": 56789012345
    },
    {
      "profissional_id": "PROF06",
      "banco": "Banco Inter",
      "agencia": "0001",
      "conta": "123456-7",
      "pix": "andre@clinica.com"
    },
    {
      "profissional_id": "PROF07",
      "banco": "Nubank",
      "agencia": "0001",
      "conta": "234567-8",
      "pix": "(88) 99101-0007"
    },
    {
      "profissional_id": "PROF08",
      "banco": "Sicredi",
      "agencia": "6789-0",
      "conta": "345678-9",
      "pix": "paulo@clinica.com"
    },
    {
      "profissional_id": "PROF09",
      "banco": "C6 Bank",
      "agencia": "0001",
      "conta": "456789-0",
      "pix": "sofia@clinica.com"
    },
    {
      "profissional_id": "PROF10",
      "banco": "Banco do Nordeste",
      "agencia": "7890-1",
      "conta": "567890-1",
      "pix": "fernando.inativo@clinica.com"
    }
  ],
  "paciente": [
    {
      "_id": "PAC01",
      "nome": "Carlos Eduardo",
      "cpf": "111.222.333-44",
      "criado_em": "2026-09-10T08:00:00Z"
    },
    {
      "_id": "PAC02",
      "nome": "Mariana Souza Vasconcelos",
      "cpf": "222.333.444-55",
      "criado_em": "2026-09-10T09:00:00Z"
    },
    {
      "_id": "PAC03",
      "nome": "Mariana Souza Vasconcelos",
      "cpf": "333.444.555-66",
      "criado_em": "2026-09-11T10:00:00Z"
    },
    {
      "_id": "PAC04",
      "nome": "João Pedro Martins",
      "cpf": "444.555.666-77",
      "criado_em": "2026-09-11T11:00:00Z"
    },
    {
      "_id": "PAC05",
      "nome": "Beatriz Lima Cavalcante",
      "cpf": "555.666.777-88",
      "criado_em": "2026-09-12T14:00:00Z"
    },
    {
      "_id": "PAC06",
      "nome": "Marcos Vinicius Freitas",
      "cpf": "666.777.888-99",
      "criado_em": "2026-09-12T15:00:00Z"
    },
    {
      "_id": "PAC07",
      "nome": "Amanda Costa Ribeiro",
      "cpf": "777.888.999-00",
      "criado_em": "2026-09-13T09:00:00Z"
    },
    {
      "_id": "PAC08",
      "nome": "Felipe Silva Santos",
      "cpf": "888.999.000-11",
      "criado_em": "2026-09-13T10:00:00Z"
    },
    {
      "_id": "PAC09",
      "nome": "Larissa Gomes Nogueira",
      "cpf": "999.000.111-22",
      "criado_em": "2026-09-14T11:00:00Z"
    },
    {
      "_id": "PAC10",
      "nome": "Gabriela Rocha Mendes",
      "cpf": "000.111.222-33",
      "criado_em": "2026-09-14T14:00:00Z"
    }
  ],
  "procedimento": [
    {
      "_id": "PROC01",
      "nome": "Limpeza e Profilaxia",
      "descricao": "Remoção de tártaro e biofilme",
      "valor_base": 150,
      "ativo": true
    },
    {
      "_id": "PROC02",
      "nome": "Restauração em Resina",
      "descricao": "Restauração estética direta em resina composta",
      "valor_base": 180,
      "ativo": true
    },
    {
      "_id": "PROC03",
      "nome": "Extração Simples",
      "descricao": "Exodontia convencional de dente permanente",
      "valor_base": 220,
      "ativo": true
    },
    {
      "_id": "PROC04",
      "nome": "Tratamento de Canal",
      "descricao": "Endodontia mecanizada em molar",
      "valor_base": 850,
      "ativo": true
    },
    {
      "_id": "PROC05",
      "nome": "Clareamento Dental",
      "descricao": "Clareamento a laser em consultório",
      "valor_base": 900,
      "ativo": true
    },
    {
      "_id": "PROC06",
      "nome": "Implante Dentário",
      "descricao": "Instalação de implante de titânio unitário",
      "valor_base": 2200,
      "ativo": true
    },
    {
      "_id": "PROC07",
      "nome": "Manutenção Ortodôntica",
      "descricao": "Ativação periódica e troca de ligaduras",
      "valor_base": 130,
      "ativo": true
    },
    {
      "_id": "PROC08",
      "nome": "Raspagem Periodontal",
      "descricao": "Raspagem supra e subgengival por sextante",
      "valor_base": 300,
      "ativo": true
    },
    {
      "_id": "PROC09",
      "nome": "Prótese Total Removível",
      "descricao": "Confecção de prótese acrílica bimaxilar",
      "valor_base": 1600,
      "ativo": true
    },
    {
      "_id": "PROC10",
      "nome": "Aplicação Tópica de Flúor",
      "descricao": "Procedimento preventivo descontinuado",
      "valor_base": 80,
      "ativo": false
    }
  ],
  "contrato": [
    {
      "profissional_id": "PROF01",
      "procedimento_id": "PROC07",
      "porcentagem_padrao": 50,
      "porcentagem_com_insumo_clinica": 40
    },
    {
      "profissional_id": "PROF01",
      "procedimento_id": "PROC01",
      "porcentagem_padrao": -15,
      "porcentagem_com_insumo_clinica": 0
    },
    {
      "profissional_id": "PROF02",
      "procedimento_id": "PROC04",
      "porcentagem_padrao": 45,
      "porcentagem_com_insumo_clinica": 35
    },
    {
      "profissional_id": "PROF03",
      "procedimento_id": "PROC08",
      "porcentagem_padrao": 40,
      "porcentagem_com_insumo_clinica": 30
    },
    {
      "profissional_id": "PROF04",
      "procedimento_id": "PROC06",
      "porcentagem_padrao": 35,
      "porcentagem_com_insumo_clinica": 25
    },
    {
      "profissional_id": "PROF05",
      "procedimento_id": "PROC01",
      "porcentagem_padrao": 40,
      "porcentagem_com_insumo_clinica": 30
    },
    {
      "profissional_id": "PROF05",
      "procedimento_id": "PROC02",
      "porcentagem_padrao": 40,
      "porcentagem_com_insumo_clinica": 30
    },
    {
      "profissional_id": "PROF06",
      "procedimento_id": "PROC03",
      "porcentagem_padrao": 50,
      "porcentagem_com_insumo_clinica": 40
    },
    {
      "profissional_id": "PROF08",
      "procedimento_id": "PROC09",
      "porcentagem_padrao": 40,
      "porcentagem_com_insumo_clinica": 30
    },
    {
      "profissional_id": "PROF09",
      "procedimento_id": "PROC05",
      "porcentagem_padrao": 45,
      "porcentagem_com_insumo_clinica": 35
    }
  ],
  "servicoRealizado": [
    {
      "_id": "SR01",
      "data_atendimento": "2026-09-20T10:00:00Z",
      "profissional_id": "PROF01   ",
      "atendente_id": "U03",
      "procedimento_id": "PROC07",
      "paciente_id": "PAC01",
      "paciente_tipo": "PARTICULAR",
      "status_repasse": "PENDENTE",
      "data_repasse": "null"
    },
    {
      "_id": "SR02",
      "data_atendimento": "2026-09-21T11:00:00Z",
      "profissional_id": "PROF02",
      "atendente_id": "U03",
      "procedimento_id": "PROC04",
      "paciente_id": "PAC02",
      "paciente_tipo": "PARTICULAR",
      "status_repasse": "PENDENTE",
      "data_repasse": "null"
    },
    {
      "_id": "SR03",
      "data_atendimento": "2026-09-22T09:30:00Z",
      "profissional_id": "PROF05",
      "atendente_id": "U04",
      "procedimento_id": "PROC01",
      "paciente_id": "PAC03",
      "paciente_tipo": "CCONVENIO",
      "status_repasse": "PAGO",
      "data_repasse": "2026-09-30T17:00:00Z"
    },
    {
      "_id": "SR04",
      "data_atendimento": "2026-09-23T14:00:00Z",
      "profissional_id": "PROF05",
      "atendente_id": "U03",
      "procedimento_id": "PROC02",
      "paciente_id": "PAC04",
      "paciente_tipo": "PARTICULAR",
      "status_repasse": "PAGO",
      "data_repasse": "2026-09-30T17:00:00Z"
    },
    {
      "_id": "SR05",
      "data_atendimento": "2026-09-24T15:30:00Z",
      "profissional_id": "PROF04",
      "atendente_id": "U04",
      "procedimento_id": "PROC06",
      "paciente_id": "PAC05",
      "paciente_tipo": "PARTICULAR",
      "status_repasse": "PENDENTE",
      "data_repasse": "null"
    },
    {
      "_id": "SR06",
      "data_atendimento": "2026-09-25T16:00:00Z",
      "profissional_id": "PROF03",
      "atendente_id": "U03",
      "procedimento_id": "PROC08",
      "paciente_id": "PAC06",
      "paciente_tipo": "PARTICULAR",
      "status_repasse": "PAGO",
      "data_repasse": "2026-09-30T17:00:00Z"
    },
    {
      "_id": "SR07",
      "data_atendimento": "2026-09-26T08:30:00Z",
      "profissional_id": "PROF06",
      "atendente_id": "U04",
      "procedimento_id": "PROC03",
      "paciente_id": "PAC07",
      "paciente_tipo": "PARTICULAR",
      "status_repasse": "PENDENTE",
      "data_repasse": "null"
    },
    {
      "_id": "SR08",
      "data_atendimento": "2026-09-27T10:30:00Z",
      "profissional_id": "PROF01   ",
      "atendente_id": "U03",
      "procedimento_id": "PROC07",
      "paciente_id": "PAC08",
      "paciente_tipo": "PARTICULAR",
      "status_repasse": "PAGO",
      "data_repasse": "2026-09-30T17:00:00Z"
    },
    {
      "_id": "SR09",
      "data_atendimento": "2026-09-28T14:30:00Z",
      "profissional_id": "PROF09",
      "atendente_id": "U04",
      "procedimento_id": "PROC05",
      "paciente_id": "PAC09",
      "paciente_tipo": "CONVENIO",
      "status_repasse": "PENDENTE",
      "data_repasse": "null"
    },
    {
      "_id": "SR10",
      "data_atendimento": "2026-09-29T16:30:00Z",
      "profissional_id": "PROF08",
      "atendente_id": "U03",
      "procedimento_id": "PROC09",
      "paciente_id": "PAC10",
      "paciente_tipo": "PARTICULAR",
      "status_repasse": "PENDENTE",
      "data_repasse": "null"
    }
  ],
  "pagamento": [
    {
      "servico_id": "SR01",
      "forma": "Dinheiro",
      "valor_bruto": 130,
      "taxa_desconto": 0,
      "status_pagamento_paciente": "PAGO",
      "valor_pago": 130,
      "data_pagamento": "2026-09-20T10:05:00Z"
    },
    {
      "servico_id": "SR02",
      "forma": "Cartão Crédito",
      "valor_bruto": 850,
      "taxa_desconto": 0,
      "status_pagamento_paciente": "PAGO",
      "valor_pago": 850,
      "data_pagamento": "2026-09-21T11:10:00Z"
    },
    {
      "servico_id": "SR03",
      "forma": "Convênio",
      "valor_bruto": 150,
      "taxa_desconto": 10,
      "status_pagamento_paciente": "PAGO",
      "valor_pago": 140,
      "data_pagamento": "2026-09-22T09:40:00Z"
    },
    {
      "servico_id": "SR04",
      "forma": "Pix",
      "valor_bruto": 180,
      "taxa_desconto": 0,
      "status_pagamento_paciente": "PAGO",
      "valor_pago": 180,
      "data_pagamento": "2026-09-23T14:10:00Z"
    },
    {
      "servico_id": "SR05",
      "forma": "Boleto",
      "valor_bruto": 2200,
      "taxa_desconto": 0,
      "status_pagamento_paciente": "PENDENTE",
      "valor_pago": 0,
      "data_pagamento": "null"
    },
    {
      "servico_id": "SR06",
      "forma": "Cartão Crédito",
      "valor_bruto": 300,
      "taxa_desconto": 0,
      "status_pagamento_paciente": "PAGO",
      "valor_pago": 300,
      "data_pagamento": "2026-09-25T16:15:00Z"
    },
    {
      "servico_id": "SR07",
      "forma": "Dinheiro",
      "valor_bruto": 220,
      "taxa_desconto": 0,
      "status_pagamento_paciente": "PAGO",
      "valor_pago": 220,
      "data_pagamento": "2026-09-26T08:45:00Z"
    },
    {
      "servico_id": "SR08",
      "forma": "Pix",
      "valor_bruto": 130,
      "taxa_desconto": 0,
      "status_pagamento_paciente": "PAGO",
      "valor_pago": 130,
      "data_pagamento": "2026-09-27T10:40:00Z"
    },
    {
      "servico_id": "SR09",
      "forma": "Convênio",
      "valor_bruto": 900,
      "taxa_desconto": 50,
      "status_pagamento_paciente": "PAGO",
      "valor_pago": 850,
      "data_pagamento": "2026-09-28T14:40:00Z"
    },
    {
      "servico_id": "SR10",
      "forma": "Cartão Crédito",
      "valor_bruto": 1600,
      "taxa_desconto": 0,
      "status_pagamento_paciente": "PENDENTE",
      "valor_pago": 0,
      "data_pagamento": "null"
    }
  ],
  "regraAplicada": [
    {
      "servico_id": "SR01",
      "usou_insumos_clinica": false,
      "porcentagem_profissional": 50
    },
    {
      "servico_id": "SR02",
      "usou_insumos_clinica": false,
      "porcentagem_profissional": 45
    },
    {
      "servico_id": "SR03",
      "usou_insumos_clinica": true,
      "porcentagem_profissional": 30
    },
    {
      "servico_id": "SR04",
      "usou_insumos_clinica": false,
      "porcentagem_profissional": 40
    },
    {
      "servico_id": "SR05",
      "usou_insumos_clinica": true,
      "porcentagem_profissional": 25
    },
    {
      "servico_id": "SR06",
      "usou_insumos_clinica": false,
      "porcentagem_profissional": 40
    },
    {
      "servico_id": "SR07",
      "usou_insumos_clinica": false,
      "porcentagem_profissional": 50
    },
    {
      "servico_id": "SR08",
      "usou_insumos_clinica": false,
      "porcentagem_profissional": 50
    },
    {
      "servico_id": "SR09",
      "usou_insumos_clinica": true,
      "porcentagem_profissional": 35
    },
    {
      "servico_id": "SR10",
      "usou_insumos_clinica": false,
      "porcentagem_profissional": 40
    }
  ],
  "financeiroCalculado": [
    {
      "servico_id": "SR01",
      "valor_profissional": 65,
      "valor_clinica": 65
    },
    {
      "servico_id": "SR02",
      "valor_profissional": 382.5,
      "valor_clinica": 467.5
    },
    {
      "servico_id": "SR03",
      "valor_profissional": 42,
      "valor_clinica": 98
    },
    {
      "servico_id": "SR04",
      "valor_profissional": 72,
      "valor_clinica": 108
    },
    {
      "servico_id": "SR05",
      "valor_profissional": 550,
      "valor_clinica": 1650
    },
    {
      "servico_id": "SR06",
      "valor_profissional": 120,
      "valor_clinica": 180
    },
    {
      "servico_id": "SR07",
      "valor_profissional": 110,
      "valor_clinica": 110
    },
    {
      "servico_id": "SR08",
      "valor_profissional": 65,
      "valor_clinica": 65
    },
    {
      "servico_id": "SR09",
      "valor_profissional": 297.5,
      "valor_clinica": 552.5
    },
    {
      "servico_id": "SR10",
      "valor_profissional": 640,
      "valor_clinica": 960
    }
  ],
  "repasseEstorno": [
    {
      "servico_id": "SR07",
      "estornado_por_id": "U03",
      "motivo": "Preço cobrado sem desconto de fidelidade do paciente.",
      "data_hora": "2026-09-27T09:15:00Z"
    }
  ]
};

const OBJECT_ID_PREFIXES = {
  usuario: '65000000000000000000',
  profissional: '66000000000000000000',
  procedimento: '67000000000000000000',
  paciente: '68000000000000000000',
  servico: '69000000000000000000',
};

function cleanCode(value) {
  return String(value).trim();
}

function objectIdFromCode(kind, value) {
  const code = cleanCode(value);
  const match = code.match(/(\d+)$/);

  if (!match) {
    throw new Error(`[seed] Código inválido para ${kind}: ${code}`);
  }

  const suffix = match[1].padStart(4, '0');
  const id = `${OBJECT_ID_PREFIXES[kind]}${suffix}`;

  if (!/^[0-9a-f]{24}$/i.test(id)) {
    throw new Error(`[seed] ObjectId gerado é inválido: ${id}`);
  }

  return id;
}

function nullableDate(value) {
  if (
    value === null ||
    value === undefined ||
    value === '' ||
    String(value).trim().toLowerCase() === 'null'
  ) {
    return null;
  }

  return new Date(value);
}

function required(map, key, label) {
  const value = map.get(cleanCode(key));

  if (!value) {
    throw new Error(`[seed] ${label} não encontrado para o código ${key}.`);
  }

  return value;
}

function parseFuncoes(value) {
  const funcoes = JSON.parse(value);

  return funcoes.map((funcao) => {
    if (funcao === 'ADMIN') return Funcao.ADMIN;
    if (funcao === 'ATENDENTE') return Funcao.ATENDENTE;

    throw new Error(`[seed] Função de usuário inválida: ${funcao}`);
  });
}

function parseFormaPagamento(value) {
  const normalized = String(value).trim().toUpperCase();

  const formas = {
    PIX: FormaPagamento.PIX,
    DINHEIRO: FormaPagamento.DINHEIRO,
    'CARTÃO DÉBITO': FormaPagamento.CARTAO_DEBITO,
    'CARTAO DEBITO': FormaPagamento.CARTAO_DEBITO,
    'CARTÃO CRÉDITO': FormaPagamento.CARTAO_CREDITO,
    'CARTAO CREDITO': FormaPagamento.CARTAO_CREDITO,
    CONVÊNIO: FormaPagamento.CONVENIO,
    CONVENIO: FormaPagamento.CONVENIO,
    BOLETO: FormaPagamento.BOLETO,
  };

  const forma = formas[normalized];

  if (!forma) {
    throw new Error(`[seed] Forma de pagamento inválida: ${value}`);
  }

  return forma;
}

function parseTipoPaciente(value) {
  const normalized = String(value).trim().toUpperCase();

  if (normalized === 'PARTICULAR') return TipoPaciente.PARTICULAR;
  if (normalized === 'CONVENIO' || normalized === 'CCONVENIO') {
    return TipoPaciente.CONVENIO;
  }

  throw new Error(`[seed] Tipo de paciente inválido: ${value}`);
}

function parseStatusPagamento(value) {
  const normalized = String(value).trim().toUpperCase();

  if (normalized === 'PENDENTE') return StatusPagamento.PENDENTE;
  if (normalized === 'PARCIAL') return StatusPagamento.PARCIAL;
  if (normalized === 'PAGO') return StatusPagamento.PAGO;

  throw new Error(`[seed] Status de pagamento inválido: ${value}`);
}

function parseStatusRepasse(value) {
  const normalized = String(value).trim().toUpperCase();

  if (normalized === 'PENDENTE') return StatusRepasse.PENDENTE;
  if (normalized === 'PAGO') return StatusRepasse.PAGO;
  if (normalized === 'ESTORNADO') return StatusRepasse.ESTORNADO;

  throw new Error(`[seed] Status de repasse inválido: ${value}`);
}

async function resolvePasswordHash(row) {
  const spreadsheetHash = row.senha_hash;

  try {
    if (await compare(SENHA_TESTE, spreadsheetHash)) {
      return spreadsheetHash;
    }
  } catch {
    // Se o hash da planilha estiver inválido, ele será regenerado abaixo.
  }

  console.warn(
    `[seed] Hash de ${row._id} não corresponde à senha de teste informada na planilha. ` +
      'O hash será regenerado usando o salt informado.',
  );

  return hash(SENHA_TESTE, row.salt);
}

function validateSource() {
  const usuarioCodes = new Set(source.usuario.map((row) => cleanCode(row._id)));
  const profissionalCodes = new Set(
    source.profissional.map((row) => cleanCode(row._id)),
  );
  const procedimentoCodes = new Set(
    source.procedimento.map((row) => cleanCode(row._id)),
  );
  const pacienteCodes = new Set(
    source.paciente.map((row) => cleanCode(row._id)),
  );

  for (const row of source.dadosBancarios) {
    if (!profissionalCodes.has(cleanCode(row.profissional_id))) {
      throw new Error(
        `[seed] dadosBancarios referencia profissional inexistente: ${row.profissional_id}`,
      );
    }
  }

  for (const row of source.contrato) {
    if (!profissionalCodes.has(cleanCode(row.profissional_id))) {
      throw new Error(
        `[seed] contrato referencia profissional inexistente: ${row.profissional_id}`,
      );
    }
    if (!procedimentoCodes.has(cleanCode(row.procedimento_id))) {
      throw new Error(
        `[seed] contrato referencia procedimento inexistente: ${row.procedimento_id}`,
      );
    }
  }

  const pagamentoCodes = new Set(
    source.pagamento.map((row) => cleanCode(row.servico_id)),
  );
  const regraCodes = new Set(
    source.regraAplicada.map((row) => cleanCode(row.servico_id)),
  );
  const financeiroCodes = new Set(
    source.financeiroCalculado.map((row) => cleanCode(row.servico_id)),
  );

  for (const row of source.servicoRealizado) {
    const servicoId = cleanCode(row._id);

    if (!profissionalCodes.has(cleanCode(row.profissional_id))) {
      throw new Error(
        `[seed] Serviço ${servicoId} referencia profissional inexistente: ${row.profissional_id}`,
      );
    }
    if (!usuarioCodes.has(cleanCode(row.atendente_id))) {
      throw new Error(
        `[seed] Serviço ${servicoId} referencia atendente inexistente: ${row.atendente_id}`,
      );
    }
    if (!procedimentoCodes.has(cleanCode(row.procedimento_id))) {
      throw new Error(
        `[seed] Serviço ${servicoId} referencia procedimento inexistente: ${row.procedimento_id}`,
      );
    }
    if (!pacienteCodes.has(cleanCode(row.paciente_id))) {
      throw new Error(
        `[seed] Serviço ${servicoId} referencia paciente inexistente: ${row.paciente_id}`,
      );
    }
    if (!pagamentoCodes.has(servicoId)) {
      throw new Error(`[seed] Pagamento não encontrado para ${servicoId}.`);
    }
    if (!regraCodes.has(servicoId)) {
      throw new Error(`[seed] Regra aplicada não encontrada para ${servicoId}.`);
    }
    if (!financeiroCodes.has(servicoId)) {
      throw new Error(
        `[seed] Financeiro calculado não encontrado para ${servicoId}.`,
      );
    }
  }
}

async function seedUsuarios() {
  for (const row of source.usuario) {
    const id = objectIdFromCode('usuario', row._id);
    const senhaHash = await resolvePasswordHash(row);

    const scalarData = {
      nome: row.nome,
      email: row.email,
      senhaHash,
      salt: row.salt,
      funcoes: parseFuncoes(row.funcoes),
      ativo: row.ativo,
      anonimizado: false,
      criadoEm: new Date(row.criado_em),
    };

    await prisma.usuario.upsert({
      where: { id },
      update: scalarData,
      create: { id, ...scalarData },
    });
  }

  console.log(`[seed] ${source.usuario.length} usuários carregados.`);
}

async function seedProcedimentos() {
  for (const row of source.procedimento) {
    const id = objectIdFromCode('procedimento', row._id);

    const scalarData = {
      nome: row.nome,
      descricao: row.descricao,
      valorBase: row.valor_base,
      ativo: row.ativo,
    };

    await prisma.procedimento.upsert({
      where: { id },
      update: scalarData,
      create: { id, ...scalarData },
    });
  }

  console.log(`[seed] ${source.procedimento.length} procedimentos carregados.`);
}

async function seedPacientes() {
  for (const row of source.paciente) {
    const id = objectIdFromCode('paciente', row._id);

    const scalarData = {
      nome: row.nome,
      anonimizado: false,
      criadoEm: new Date(row.criado_em),
    };

    await prisma.paciente.upsert({
      where: { id },
      update: scalarData,
      create: { id, ...scalarData },
    });
  }

  console.log(`[seed] ${source.paciente.length} pacientes carregados.`);
}

async function seedProfissionais() {
  const procedimentos = new Map(
    source.procedimento.map((row) => [
      cleanCode(row._id),
      objectIdFromCode('procedimento', row._id),
    ]),
  );

  for (const row of source.profissional) {
    const code = cleanCode(row._id);
    const id = objectIdFromCode('profissional', code);

    const banco = source.dadosBancarios.find(
      (item) => cleanCode(item.profissional_id) === code,
    );

    const dadosBancarios = banco
      ? {
          banco: banco.banco,
          agencia: banco.agencia,
          conta: banco.conta,
          pix: String(banco.pix),
        }
      : null;

    const contratos = source.contrato
      .filter((item) => cleanCode(item.profissional_id) === code)
      .map((item) => ({
        procedimentoId: required(
          procedimentos,
          item.procedimento_id,
          'Procedimento do contrato',
        ),
        porcentagemPadrao: item.porcentagem_padrao,
        porcentagemComInsumoClinica: item.porcentagem_com_insumo_clinica,
      }));

    const scalarData = {
      nome: row.nome,
      email: row.email,
      cro: row.cro,
      especialidade: row.especialidade,
      ativo: row.ativo,
      anonimizado: false,
      criadoEm: new Date(row.criado_em),
    };

    await prisma.profissional.upsert({
      where: { id },
      update: {
        ...scalarData,
        dadosBancarios: dadosBancarios
          ? { set: dadosBancarios }
          : { unset: true },
        contratos: { set: contratos },
      },
      create: {
        id,
        ...scalarData,
        dadosBancarios,
        contratos,
      },
    });
  }

  console.log(
    `[seed] ${source.profissional.length} profissionais, dados bancários e contratos carregados.`,
  );
}

async function seedServicos() {
  const usuarios = new Map(
    source.usuario.map((row) => [
      cleanCode(row._id),
      objectIdFromCode('usuario', row._id),
    ]),
  );
  const profissionais = new Map(
    source.profissional.map((row) => [
      cleanCode(row._id),
      objectIdFromCode('profissional', row._id),
    ]),
  );
  const procedimentos = new Map(
    source.procedimento.map((row) => [
      cleanCode(row._id),
      objectIdFromCode('procedimento', row._id),
    ]),
  );
  const pacientes = new Map(
    source.paciente.map((row) => [
      cleanCode(row._id),
      objectIdFromCode('paciente', row._id),
    ]),
  );

  const pacienteRows = new Map(
    source.paciente.map((row) => [cleanCode(row._id), row]),
  );
  const procedimentoRows = new Map(
    source.procedimento.map((row) => [cleanCode(row._id), row]),
  );
  const pagamentos = new Map(
    source.pagamento.map((row) => [cleanCode(row.servico_id), row]),
  );
  const regras = new Map(
    source.regraAplicada.map((row) => [cleanCode(row.servico_id), row]),
  );
  const financeiros = new Map(
    source.financeiroCalculado.map((row) => [
      cleanCode(row.servico_id),
      row,
    ]),
  );
  const estornos = new Map(
    source.repasseEstorno.map((row) => [cleanCode(row.servico_id), row]),
  );

  for (const row of source.servicoRealizado) {
    const code = cleanCode(row._id);
    const id = objectIdFromCode('servico', code);
    const profissionalId = required(
      profissionais,
      row.profissional_id,
      'Profissional do serviço',
    );
    const atendenteId = required(
      usuarios,
      row.atendente_id,
      'Atendente do serviço',
    );
    const procedimentoId = required(
      procedimentos,
      row.procedimento_id,
      'Procedimento do serviço',
    );
    const pacienteId = required(
      pacientes,
      row.paciente_id,
      'Paciente do serviço',
    );

    const paciente = required(
      pacienteRows,
      row.paciente_id,
      'Dados do paciente',
    );
    const procedimento = required(
      procedimentoRows,
      row.procedimento_id,
      'Dados do procedimento',
    );
    const pagamentoRow = required(pagamentos, code, 'Pagamento');
    const regraRow = required(regras, code, 'Regra aplicada');
    const financeiroRow = required(financeiros, code, 'Financeiro calculado');
    const estornoRow = estornos.get(code);

    const pacienteSnapshot = {
      nome: paciente.nome,
      tipo: parseTipoPaciente(row.paciente_tipo),
    };
    const procedimentoSnapshot = {
      procedimentoId,
      nome: procedimento.nome,
    };
    const pagamento = {
      forma: parseFormaPagamento(pagamentoRow.forma),
      valorBruto: pagamentoRow.valor_bruto,
      taxaDesconto: pagamentoRow.taxa_desconto,
      status: parseStatusPagamento(
        pagamentoRow.status_pagamento_paciente,
      ),
      valorPago: pagamentoRow.valor_pago,
      dataPagamento: nullableDate(pagamentoRow.data_pagamento),
      parcelas: [],
    };
    const regraAplicada = {
      usouInsumosClinica: regraRow.usou_insumos_clinica,
      porcentagemProfissional: regraRow.porcentagem_profissional,
    };
    const financeiroCalculado = {
      valorProfissional: financeiroRow.valor_profissional,
      valorClinica: financeiroRow.valor_clinica,
    };
    const repasseEstorno = estornoRow
      ? {
          motivo: estornoRow.motivo,
          estornadoPorId: required(
            usuarios,
            estornoRow.estornado_por_id,
            'Usuário responsável pelo estorno',
          ),
          dataHora: new Date(estornoRow.data_hora),
        }
      : null;

    const scalarData = {
      dataAtendimento: new Date(row.data_atendimento),
      profissionalId,
      procedimentoId,
      atendenteId,
      pacienteId,
      statusRepasse: parseStatusRepasse(row.status_repasse),
      dataRepasse: nullableDate(row.data_repasse),
      // A planilha não possui criado_em para ServiçoRealizado.
      // Usamos data_atendimento para manter o seed determinístico.
      criadoEm: new Date(row.data_atendimento),
    };

    await prisma.servicoRealizado.upsert({
      where: { id },
      update: {
        ...scalarData,
        pacienteSnapshot: { set: pacienteSnapshot },
        procedimentoSnapshot: { set: procedimentoSnapshot },
        pagamento: { set: pagamento },
        regraAplicada: { set: regraAplicada },
        financeiroCalculado: { set: financeiroCalculado },
        repasseEstorno: repasseEstorno
          ? { set: repasseEstorno }
          : { unset: true },
      },
      create: {
        id,
        ...scalarData,
        pacienteSnapshot,
        procedimentoSnapshot,
        pagamento,
        regraAplicada,
        financeiroCalculado,
        repasseEstorno,
      },
    });
  }

  console.log(
    `[seed] ${source.servicoRealizado.length} serviços realizados e dados financeiros carregados.`,
  );
}

async function main() {
  validateSource();

  console.log('[seed] Iniciando carga inicial da Clínica Integrare...');
  console.warn(
    '[seed] Compatibilidade: os códigos da planilha (U01, PROF01, etc.) são convertidos em ObjectIds determinísticos.',
  );
  console.warn(
    '[seed] Compatibilidade: CCONVENIO é normalizado para CONVENIO e espaços extras em códigos são removidos.',
  );
  console.warn(
    '[seed] O campo CPF existe na planilha, mas não existe no model Paciente do schema.prisma atual; por isso não é persistido.',
  );

  await seedUsuarios();
  await seedProcedimentos();
  await seedPacientes();
  await seedProfissionais();
  await seedServicos();

  console.log('[seed] Carga inicial concluída com sucesso.');
}

try {
  await main();
} catch (error) {
  console.error('[seed] Erro ao executar a carga inicial:', error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
