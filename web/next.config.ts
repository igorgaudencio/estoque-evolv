import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  output:'standalone',poweredByHeader:false,
  // Protege também o HTML, que não passa pelo Helmet da API.
  async headers(){return [{source:'/:path*',headers:[
    {key:'X-Frame-Options',value:'DENY'},
    {key:'Content-Security-Policy',value:"frame-ancestors 'none'; object-src 'none'; base-uri 'self'"},
    {key:'X-Content-Type-Options',value:'nosniff'},
    {key:'Referrer-Policy',value:'no-referrer'},
  ]}];},
  async rewrites(){return [{source:'/api/:path*',destination:`${process.env.API_INTERNAL_URL||'http://localhost:3000'}/api/:path*`}];}
};
export default nextConfig;
