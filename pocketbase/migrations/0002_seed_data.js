migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')

    try {
      app.findAuthRecordByEmail('_pb_users_auth_', 'carlos@nucleogestaopublica.com.br')
    } catch (_) {
      const record = new Record(users)
      record.setEmail('carlos@nucleogestaopublica.com.br')
      record.setPassword('Skip@Pass')
      record.setVerified(true)
      record.set('name', 'Carlos Admin')
      app.save(record)
    }

    const contracts = app.findCollectionByNameOrId('contracts')

    const seedContracts = [
      {
        title: 'Manutenção Preventiva SP',
        contract_number: 'CTR-2023-001',
        client: 'Alpha S.A.',
        contracted_company: 'TechCorp Infra',
        object: 'Serviços de manutenção preventiva mensal em equipamentos de rede.',
        start_date: '2023-01-15 12:00:00.000Z',
        validity_end: '2024-01-15 12:00:00.000Z',
        technical_responsible: 'Eng. Roberto Silva',
        status: 'expired',
        services: [
          { id: 's1', description: 'Visitas Técnicas', totalQuantity: 12, executedQuantity: 12 },
          { id: 's2', description: 'Laudos Emitidos', totalQuantity: 12, executedQuantity: 12 },
        ],
        total_value: 12000,
        executed_value: 12000,
      },
      {
        title: 'Treinamento de Cibersegurança',
        contract_number: 'CTR-2023-045',
        client: 'Banco Beta',
        contracted_company: 'TechCorp Security',
        object: 'Treinamento corporativo sobre segurança da informação para colaboradores.',
        start_date: '2023-11-01 12:00:00.000Z',
        validity_end: '2024-11-01 12:00:00.000Z',
        technical_responsible: 'Dra. Márcia Oliveira',
        status: 'active',
        services: [
          {
            id: 's3',
            description: 'Horas de Treinamento',
            totalQuantity: 100,
            executedQuantity: 45,
          },
          {
            id: 's4',
            description: 'Material Didático (Kits)',
            totalQuantity: 50,
            executedQuantity: 50,
          },
          {
            id: 's5',
            description: 'Certificados Emitidos',
            totalQuantity: 50,
            executedQuantity: 20,
          },
        ],
        total_value: 50000,
        executed_value: 22500,
      },
      {
        title: 'Consultoria de Migração Cloud',
        contract_number: 'CTR-2024-012',
        client: 'Gama Varejo',
        contracted_company: 'TechCorp Consulting',
        object: 'Apoio na migração de 50 servidores físicos para infraestrutura em nuvem.',
        start_date: '2024-02-01 12:00:00.000Z',
        validity_end: '2025-02-01 12:00:00.000Z',
        technical_responsible: 'Carlos Mendes',
        status: 'expiring_soon',
        services: [
          { id: 's6', description: 'Servidores Migrados', totalQuantity: 50, executedQuantity: 42 },
          {
            id: 's7',
            description: 'Horas de Consultoria',
            totalQuantity: 200,
            executedQuantity: 180,
          },
        ],
        total_value: 100000,
        executed_value: 84000,
      },
    ]

    for (const data of seedContracts) {
      try {
        app.findFirstRecordByData('contracts', 'contract_number', data.contract_number)
      } catch (_) {
        const record = new Record(contracts)
        for (const [key, value] of Object.entries(data)) {
          record.set(key, value)
        }
        app.save(record)
      }
    }
  },
  (app) => {
    const contracts = app.findRecordsByFilter('contracts', "contract_number ~ 'CTR-'", '', 100, 0)
    for (const c of contracts) {
      app.delete(c)
    }
  },
)
