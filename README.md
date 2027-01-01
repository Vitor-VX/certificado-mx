# Acta de Noviazgo MX
Oferta low ticket México: Acta de Noviazgo personalizada (4 modelos), planes provisionales Básico $79 / Completo $140 MXN.
Flujo: datos+foto se guardan primero (foto R2, pedido MongoDB) y solo entonces se genera SPEI/OXXO in-page vía XPag. Entrega automática tras pago confirmado.

## Env vars (Vercel, nunca en chat)
MONGODB_URI, MONGODB_DB (opcional, default acta_noviazgo), R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY,
XPAG_API_BASE, XPAG_CLIENT_ID, XPAG_CLIENT_SECRET, RESEND_API_KEY, RESEND_FROM, APP_BASE_URL, ADMIN_PASSWORD,
OWNER_EMAIL (opcional, aviso de venta), NEXT_PUBLIC_META_PIXEL_ID (opcional, pixel nuevo cuando haya campaña).

## Interfaz local

1. Ejecuta npm install.
2. Ejecuta npm run dev.
3. Abre http://localhost:3000.

La página incluye una galería de certificados, una colección adaptable a móviles y un proceso interactivo. Al elegir un plan se abre /crear, con pasos para diseños, datos y pago. El plan Completo cuesta $140 MXN y guarda el segundo modelo en el pedido. Las imágenes de muestra están en public/modelos y contienen nombres ficticios.

El contador dura 15 minutos y se reinicia automáticamente al llegar a cero. También se reinicia al recargar la página. El contador es visual y no modifica los precios.

Para generar pagos reales se necesitan las variables de entorno indicadas arriba. Tras la confirmación del pago, el certificado se genera y se envía automáticamente por correo.

## Opiniones y bonos

Los bonos se muestran en un carrusel en la sección de bonos y se pueden descargar desde el panel administrativo. Para mostrar capturas auténticas de compradores, guarda las imágenes autorizadas en public/opiniones y agrega sus rutas y textos alternativos a components/buyer-screenshots.js. Hasta entonces se muestra un aviso sin testimonios inventados.



## Búsqueda de ciudades

Opcionalmente configura GOOGLE_MAPS_API_KEY con una clave de un proyecto que tenga habilitada Places API (New). El checkout mostrará sugerencias de ciudades de México. Sin la clave, o si la búsqueda falla, el campo permite escribir la ciudad manualmente.

## Painel de vendas

Acesse /admin e entre com a senha definida em ADMIN_PASSWORD. O painel mostra pedidos, referências de pagamento geradas, pagamentos confirmados, receita paga e certificados enviados. Abra um pedido para ver os dados da personalização, baixar a foto e reenviar a entrega automática se falhar.

A origem é registrada em novos pedidos a partir de utm_source, utm_medium, utm_campaign, utm_content, utm_term, utm_id, campaign_id, adset_id, ad_id e creative_id. Use, por exemplo, /?utm_source=facebook&utm_campaign=noviazgo&utm_content=criativo_01. Pedidos antigos sem identificação aparecem como não identificados.

## Entrega automática

Após a confirmação do pagamento pelo webhook XPag, o certificado é gerado automaticamente (lib/certificate.js, lógica calibrada dos 4 modelos em assets/) e enviado direto ao cliente pelo Resend, em PDF anexo — sem aviso de preparação. Básico: 1 certificado, sem bônus. Completo: os 2 certificados escolhidos + os quatro links de bônus R2 de lib/bonus-links.js (substituíveis por BONUS_DEDICATORIA_URL, BONUS_FONDO_URL, BONUS_ANIVERSARIO_URL e BONUS_ACABADO_URL). Configure RESEND_API_KEY e RESEND_FROM (formato `Nome <correo@dominio>`; sem os sinais <> o código corrige).

Se a entrega falhar, o motivo fica em customerEmailError no pedido e o botão "Enviar certificado(s) agora" no painel tenta de novo. Webhook duplicado não reenvia (trava + idempotência do Resend).

