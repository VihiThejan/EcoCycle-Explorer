export const NetworkTest = {
  // Test basic connectivity to your laptop
  async testBasicConnectivity(ip: string = '192.168.142.1:4000'): Promise<boolean> {
    try {
      console.log(`🔍 Testing basic connectivity to ${ip}...`);
      
      // Test with a simple HTTP request to common port
      const response = await fetch(`http://${ip}:4000/api/alive`, {
        method: 'GET',
        timeout: 5000,
      });
      
      console.log(`Response status: ${response.status}`);
      return response.ok;
    } catch (error) {
      console.error('❌ Basic connectivity failed:', error);
      return false;
    }
  },

  // Test if the specific endpoint is accessible
  async testAuthEndpoint(ip: string = '192.168.142.1:4000'): Promise<boolean> {
    try {
      console.log(`🔍 Testing auth endpoint...`);
      
      const response = await fetch(`http://${ip}:4000/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ test: 'connectivity' }),
        timeout: 5000,
      });
      
      // We expect 400/500 error (validation), but not network error
      console.log(`Auth endpoint status: ${response.status}`);
      return response.status !== undefined;
    } catch (error) {
      console.error('❌ Auth endpoint test failed:', error);
      return false;
    }
  },

  // Run all tests
  async runFullTest(): Promise<{ success: boolean; details: string }> {
    const results = [];
    
    try {
      // Test 1: Basic connectivity
      const basicTest = await this.testBasicConnectivity();
      results.push(`Basic connectivity: ${basicTest ? '✅' : '❌'}`);
      
      if (!basicTest) {
        return {
          success: false,
          details: results.join('\n') + '\n\n🚨 Server not accessible. Check:\n1. Server is running\n2. Listen on 0.0.0.0\n3. Windows Firewall'
        };
      }
      
      // Test 2: Auth endpoint
      const authTest = await this.testAuthEndpoint();
      results.push(`Auth endpoint: ${authTest ? '✅' : '❌'}`);
      
      return {
        success: basicTest && authTest,
        details: results.join('\n')
      };
      
    } catch (error) {
      return {
        success: false,
        details: `Test failed: ${error}`
      };
    }
  }
};