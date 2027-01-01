/** @type {import('next').NextConfig} */
export default {
  experimental:{
    serverComponentsExternalPackages:['@napi-rs/canvas','sharp'],
    outputFileTracingIncludes:{
      '/api/webhooks/xpag':['./assets/**/*'],
      '/api/admin/orders':['./assets/**/*']
    }
  }
};
