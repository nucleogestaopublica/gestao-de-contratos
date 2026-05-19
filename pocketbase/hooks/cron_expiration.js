cronAdd('check_expiring_contracts', '0 8 * * *', () => {
  const today = new Date()
  today.setDate(today.getDate() + 45)

  const yyyy = today.getFullYear()
  const mm = String(today.getMonth() + 1).padStart(2, '0')
  const dd = String(today.getDate()).padStart(2, '0')
  const targetDate = `${yyyy}-${mm}-${dd}`

  const records = $app.findRecordsByFilter(
    'contracts',
    `validity_end >= '${targetDate} 00:00:00.000Z' && validity_end <= '${targetDate} 23:59:59.999Z'`,
    '',
    1000,
    0,
  )

  for (let i = 0; i < records.length; i++) {
    const record = records[i]
    $app.expandRecord(record, ['client_relation'])

    let clientName = record.getString('client')
    const expanded = record.expanded()
    if (expanded && expanded['client_relation']) {
      clientName = expanded['client_relation'].getString('name') || clientName
    }

    const title = record.getString('title')
    const contractNumber = record.getString('contract_number')
    const validityEnd = record.getString('validity_end').split(' ')[0]

    try {
      const message = new MailerMessage({
        from: {
          address: $app.settings().meta.senderAddress || 'no-reply@goskip.app',
          name: $app.settings().meta.senderName || 'Gestão de Contratos',
        },
        to: [{ address: 'carlos@nucleogestaopublica.com.br' }],
        subject: `Alerta de Vencimento de Contrato: ${contractNumber}`,
        html: `
                    <h2>O contrato abaixo expira em exatamente 45 dias.</h2>
                    <p><strong>Número:</strong> ${contractNumber}</p>
                    <p><strong>Título:</strong> ${title}</p>
                    <p><strong>Cliente:</strong> ${clientName}</p>
                    <p><strong>Data de Vencimento:</strong> ${validityEnd}</p>
                `,
      })
      $app.newMailClient().send(message)
    } catch (err) {
      $app
        .logger()
        .error('Failed to send expiration email', 'error', err.message, 'contractId', record.id)
    }
  }
})
