import Checkout from './checkout';
export default function CheckoutPage({searchParams}){
  const plan=searchParams?.plan==='completo'?'completo':'esencial';
  return <Checkout initialPlan={plan}/>;
}
