# 🚀 Deployment Ready Guide: UpSkillr

Follow these steps to deploy your application. Since you prefer "drag and drop", we'll use the GitHub-integrated approach which is the standard and easiest way for both Render and Vercel.

---

## 1. Prepare your GitHub Repository
If you haven't already, push your code to a GitHub repository.
- Ensure `skillsync-backend` and `skillsync-frontend` are in the same repo or separate repos.
- **Do NOT** push your `.env` or `.env.local` files (they are ignored by default).

---

## 2. Deploy Backend (Render)

1.  **Log in** to [Render.com](https://render.com/).
2.  Click **New +** and select **Web Service**.
3.  Connect your GitHub repository.
4.  **Configure the service**:
    - **Name**: `upskillr-backend`
    - **Root Directory**: `skillsync-backend`
    - **Runtime**: `Node`
    - **Build Command**: `npm install`
    - **Start Command**: `npm start`
5.  **Environment Variables**:
    Click on **Advanced** -> **Add Environment Variable**:
    - `GROQ_API_KEY`: `your_actual_key_here`
    - `FRONTEND_URL`: (Wait until you have the Vercel URL, then update this).
    - `PORT`: `5000` (Render handles this, but setting it explicitly is safe).
6.  Click **Create Web Service**.
7.  **Copy the URL** Render gives you (e.g., `https://upskillr-backend.onrender.com`).

---

## 3. Deploy Frontend (Vercel)

1.  **Log in** to [Vercel.com](https://vercel.com/).
2.  Click **Add New...** -> **Project**.
3.  Import your GitHub repository.
4.  **Configure the Project**:
    - **Framework Preset**: `Next.js`
    - **Root Directory**: `skillsync-frontend`
5.  **Environment Variables**:
    Expand the "Environment Variables" section:
    - **Key**: `NEXT_PUBLIC_API_URL`
    - **Value**: `https://upskillr-backend.onrender.com` (The URL you copied from Render).
6.  Click **Deploy**.
7.  **Copy your Vercel URL** (e.g., `https://upskillr-frontend.vercel.app`).

---

## 4. Final Step: Sync URLs

1.  Go back to your **Render Dashboard**.
2.  Select your `upskillr-backend` service.
3.  Go to **Environment**.
4.  Update the `FRONTEND_URL` variable with your actual Vercel URL.
5.  **Save changes**. Render will automatically redeploy.

---

## ✅ Verification
- Visit your Vercel URL.
- Test the login/signup or any AI feature.
- Check the browser console if something fails to ensure the API URL is correct.
