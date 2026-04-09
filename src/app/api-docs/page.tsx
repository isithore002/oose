'use client'

import dynamic from 'next/dynamic'
import 'swagger-ui-react/swagger-ui.css'

const SwaggerUI = dynamic(() => import('swagger-ui-react'), { ssr: false })

export default function ApiDocPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white py-8 px-6 shadow-lg">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-4xl font-bold mb-2">Railway Reservation API Documentation</h1>
          <p className="text-blue-100 text-lg">
            Comprehensive API documentation for the Van Lang Tour Railway Reservation System
          </p>
          <div className="mt-4 flex gap-4 text-sm">
            <span className="bg-white/20 px-3 py-1 rounded-full">RESTful API</span>
            <span className="bg-white/20 px-3 py-1 rounded-full">OpenAPI 3.0</span>
            <span className="bg-white/20 px-3 py-1 rounded-full">JWT Authentication</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto py-8">
        <SwaggerUI url="/swagger.json" />
      </div>

      <div className="bg-gray-100 border-t border-gray-200 py-8 px-6 mt-12">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl font-bold mb-4">Design Patterns & Architecture</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="font-bold text-lg mb-2 text-blue-600">Repository Pattern</h3>
              <p className="text-gray-700">Data access abstraction layer separating business logic from database operations</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="font-bold text-lg mb-2 text-green-600">Observer Pattern</h3>
              <p className="text-gray-700">Event-driven architecture for notifications, logging, and side effects</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="font-bold text-lg mb-2 text-purple-600">Service Layer</h3>
              <p className="text-gray-700">Business logic coordination between domain models and repositories</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="font-bold text-lg mb-2 text-orange-600">State Pattern</h3>
              <p className="text-gray-700">Booking status transitions with validated state management</p>
            </div>
          </div>

          <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h3 className="font-bold text-lg mb-3">Authentication</h3>
            <p className="text-gray-700 mb-2">
              This API uses <strong>Supabase JWT tokens</strong> for authentication. Include the token in the Authorization header:
            </p>
            <code className="bg-gray-800 text-green-400 px-4 py-2 rounded block mt-2">
              Authorization: Bearer &lt;your-supabase-jwt-token&gt;
            </code>
          </div>
        </div>
      </div>
    </div>
  )
}
