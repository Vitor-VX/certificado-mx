export const dynamic='force-dynamic';

export async function POST(request){
  const key=process.env.GOOGLE_MAPS_API_KEY?.trim();
  if(!key)return Response.json({suggestions:[]});
  try{
    const body=await request.json();
    const input=typeof body.input==='string'?body.input.trim().slice(0,100):'';
    if(input.length<3)return Response.json({suggestions:[]});
    const response=await fetch('https://places.googleapis.com/v1/places:autocomplete',{
      method:'POST',
      headers:{'Content-Type':'application/json','X-Goog-Api-Key':key,'X-Goog-FieldMask':'suggestions.placePrediction.text.text'},
      body:JSON.stringify({input,languageCode:'es',regionCode:'mx',includedRegionCodes:['mx'],includedPrimaryTypes:['(cities)']}),
      cache:'no-store'
    });
    if(!response.ok)return Response.json({suggestions:[],unavailable:true},{status:502});
    const data=await response.json();
    const suggestions=(data.suggestions||[]).map(s=>s.placePrediction?.text?.text).filter(Boolean);
    return Response.json({suggestions});
  }catch{
    return Response.json({suggestions:[],unavailable:true},{status:502});
  }
}
