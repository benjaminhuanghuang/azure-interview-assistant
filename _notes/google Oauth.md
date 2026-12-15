# Google OAth

- Open console.cloud.google.com
- Create project "interview-assistant"
- Project left panel -> APIs & Services -> OAuth consent screen
- App name（Interview Assistant）、User support email、Developer contact email
- Audience: External，任何 Google 账号都能登录

Scopes 这步默认的 email/profile/openid 就够，不用额外加
Test users 阶段（应用还没走 Google 审核验证）只有你加进 Test users 列表的账号能登录，先把自己的 Google 邮箱加进去
左侧菜单 APIs & Services → Credentials → Create Credentials → OAuth client ID
Application type 选 Web application
Authorized redirect URIs 加两条：
<http://localhost:3000/api/auth/callback/google（本地开发）>
prod 域名那条，等 web 的 Container App 真实 URL 定下来再补（现在是 <https://ca-web-j2lyjh7gxdb6i.happypond-58f3a062.canadacentral.azurecontainerapps.io/api/auth/callback/google）>
创建完会给你 Client ID 和 Client Secret，分别填进 apps/web/.env.local 的 AUTH_GOOGLE_ID/AUTH_GOOGLE_SECRET（照着 .env.example 的字段名）
你拿到这两个值之后告诉我，我帮你核对 .env.local 配置对不对、顺带把 AUTH_SECRET/API_JWT_SECRET 这些也配上去跑一次本地登录测试。
