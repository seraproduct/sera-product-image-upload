export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ success: false, error: "Method not allowed" }), {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    try {
      // 1. Key আছে কিনা আগে চেক করো - এটাই আসল সমস্যা ধরা পড়বে
      if (!env.IMGBB_API_KEY) {
        console.error("IMGBB_API_KEY is missing in this Worker");
        return new Response(JSON.stringify({ success: false, error: "Server config error: IMGBB_API_KEY missing" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      const requestData = await request.formData();
      const imageFile = requestData.get("image");

      if (!imageFile) {
        return new Response(JSON.stringify({ success: false, error: "No image provided" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      const imgbbFormData = new FormData();
      imgbbFormData.append("key", env.IMGBB_API_KEY);
      imgbbFormData.append("image", imageFile);

      const response = await fetch("https://api.imgbb.com/1/upload", {
        method: "POST",
        body: imgbbFormData
      });

      const result = await response.json().catch(() => ({}));

      if (result.success && result.data?.url) {
        return new Response(JSON.stringify({ success: true, url: result.data.url }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      } else {
        // ImgBB আসলে কি বললো, ওইটা এখন লুকাবে না
        const msg = result?.error?.message || result?.error || `ImgBB failed with HTTP ${response.status}`;
        console.error("ImgBB error:", msg, result);
        return new Response(JSON.stringify({ success: false, error: String(msg) }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

    } catch (err) {
      console.error("Worker error:", err.message);
      return new Response(JSON.stringify({ success: false, error: err.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }
  }
};
