import Checkout from './checkout';
export default function CheckoutPage({searchParams}){
  const plan=searchParams?.plan==='completo'?'completo':'esencial';
  return <Checkout initialPlan={plan} initialOfferId={String(searchParams?.offer||'')} mapsEnabled={Boolean(process.env.GOOGLE_MAPS_API_KEY?.trim())}/>;
}
