import { d, defineTrack } from "./types";

/**
 * DevOps track. Topic tree from https://roadmap.sh/devops; every explanation
 * below is written for Pathforge.
 */
export const devops = defineTrack({
  slug: "devops",
  title: "DevOps",
  tagline: "Shipping and running software without drama.",
  description:
    "Linux and the network underneath, then containers, cloud, infrastructure as code, pipelines and the monitoring that tells you it is broken.",
  role: "DevOps engineer",
  theme: "danger",
  icon: "infinity",
  order: 6,
  difficulty: "INTERMEDIATE",
  sourceUrl: "https://roadmap.sh/devops",
  skipped: [],
  topics: [
    {
      slug: "scripting",
      title: "The language you script in",
      group: "Foundations",
      depth: "standard",
      covers: ["Learn a Programming Language", "Python", "Ruby", "Go", "Rust", "JavaScript / Node.js"],
      summary: "One language you can write a tool in, plus Bash for the one-liners.",
      why: "Half of operations work is a small script: read an API, loop over servers, parse a log.",
      ideas: [
        "Python is the common choice: readable, good libraries, everywhere by default.",
        "Go builds a single binary that runs anywhere, which is why so much infrastructure tooling is written in it.",
        "Node is handy when your app is JavaScript and you want one language.",
        "Rust is for tools where speed and safety matter, not for quick scripts.",
        "Bash for gluing commands. Anything longer than 20 lines belongs in a real language.",
      ],
      mistakes: ["A 400-line Bash script with no error handling. It will fail silently on line 12."],
      sources: [
        ["Python docs", "https://docs.python.org/3/"],
        ["Google: shell style guide", "https://google.github.io/styleguide/shellguide.html"],
      ],
    },
    {
      slug: "linux",
      title: "Linux and operating systems",
      group: "Foundations",
      depth: "core",
      covers: ["Operating System", "Ubuntu / Debian", "SUSE Linux", "RHEL / Derivatives", "FreeBSD", "OpenBSD", "NetBSD", "Windows"],
      summary: "Files, permissions, processes and packages on the system your services actually run on.",
      why: "Every server you touch is one of these, and the difference between Debian and RHEL is where the packages come from.",
      ideas: [
        "Everything is a file: configuration, devices, sockets.",
        "Permissions are owner, group, other, each with read, write, execute. chmod 644 and 755 cover most of it.",
        "A process has a user, a working directory and open files. ps, top and lsof show them.",
        "Debian and Ubuntu use apt. RHEL, Fedora and SUSE use dnf or zypper.",
        "Windows is the odd one out: PowerShell, services, and a different path style.",
      ],
      example:
        "A service will not start. systemctl status shows it exited 1, journalctl -u shows permission denied on a file, and chown fixes it. Three commands, one root cause.",
      code: `systemctl status myapp
journalctl -u myapp -n 50 --no-pager
chown -R app:app /srv/myapp`,
      language: "bash",
      mistakes: [
        "chmod 777 to make a permission error go away.",
        "Editing a file in production and never recording the change.",
      ],
      sources: [
        ["Ubuntu server guide", "https://ubuntu.com/server/docs"],
        ["Linux man pages", "https://man7.org/linux/man-pages/"],
      ],
    },
    {
      slug: "terminal",
      title: "The terminal",
      group: "Foundations",
      depth: "core",
      covers: ["Terminal Knowledge", "Bash", "Power Shell", "Vim / Nano / Emacs", "Text Manipulation", "Process Monitoring", "Performance Monitoring", "Networking Tools"],
      summary: "The shell, a text editor you can use over SSH, and the tools that answer 'what is happening on this box'.",
      why: "On a server with no GUI, this is the only interface you get.",
      ideas: [
        "Learn one editor well enough to edit a config over SSH. vim or nano, both are usually installed.",
        "grep, sed, awk, sort and cut turn logs into answers.",
        "top or htop for CPU and memory. df for disk. free for memory.",
        "ss or netstat for open ports, curl for HTTP, dig for DNS, tcpdump when you must see packets.",
        "Pipe things. The shell is a language for combining small tools.",
      ],
      code: `# Top 10 IPs by request count in an access log
awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -10`,
      language: "bash",
      mistakes: ["Running a destructive command before reading it twice, especially with a wildcard."],
      sources: [
        ["The Linux command line (free book)", "https://linuxcommand.org/tlcl.php"],
        ["ExplainShell", "https://explainshell.com/"],
      ],
    },
    {
      slug: "version-control-for-infra",
      title: "Version control and repo hosting",
      group: "Foundations",
      depth: "standard",
      covers: ["Version Control Systems", "Git", "VCS Hosting", "GitHub", "GitLab", "Bitbucket"],
      summary: "Git for the code and the infrastructure definitions, hosted somewhere the pipeline can reach.",
      why: "In DevOps the repository is the source of truth for what is deployed, not just for the application code.",
      ideas: [
        "Infrastructure files live in Git, reviewed like code.",
        "A protected main branch plus a pipeline is how a change gets to production.",
        "GitLab and Bitbucket bundle CI. GitHub uses Actions.",
      ],
      mistakes: ["Terraform state files or .env files committed to the repository."],
      sources: [["Pro Git", "https://git-scm.com/book/en/v2"]],
      seeAlso: [["Git, in depth", "/wiki/frontend/version-control"]],
    },
    {
      slug: "osi-and-protocols",
      title: "The OSI model and network protocols",
      group: "Networking",
      depth: "standard",
      covers: ["OSI Model", "Networking & Protocols"],
      summary: "The layers a connection passes through, from cable to application, and which tool to check at each one.",
      why: "It turns 'the network is broken' into a layer and a command.",
      ideas: [
        "Physical and link: cables, MAC addresses, switches.",
        "Network: IP addresses and routing. Internet: TCP and UDP ports.",
        "Application: HTTP, DNS, SSH, SMTP.",
        "Ping tests layer 3. curl tests layer 7. Knowing which failed halves the search.",
      ],
      mistakes: ["Debugging application code when the host cannot even resolve a name."],
      sources: [["Cloudflare: what is the OSI model?", "https://www.cloudflare.com/learning/ddos/glossary/open-systems-interconnection-model-osi/"]],
      diagram: d.layers("The stack, top down", ["Application: HTTP, DNS, SSH", "Transport: TCP, UDP, ports", "Network: IP, routing", "Link: MAC, switch", "Physical: cable, radio"]),
    },
    {
      slug: "dns-http-tls",
      title: "DNS, HTTP and TLS",
      group: "Networking",
      depth: "core",
      covers: ["DNS", "HTTP", "HTTPS", "SSL / TLS"],
      summary: "Names become addresses, requests become responses, and TLS makes the connection private.",
      why: "Most production incidents start with one of these three.",
      ideas: [
        "dig +short name shows what DNS answers. Check it before blaming the app.",
        "HTTP status codes are the first thing to read in any incident.",
        "A certificate has an expiry date. Automate renewal and alert before it lapses.",
        "TLS terminates at a proxy or load balancer more often than in the app.",
      ],
      code: `dig +short example.com
curl -sS -o /dev/null -w "%{http_code} %{time_total}s\\n" https://example.com
echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null | openssl x509 -noout -dates`,
      language: "bash",
      mistakes: ["Forgetting the certificate on a subdomain, so only www works."],
      sources: [
        ["Cloudflare: what is DNS?", "https://www.cloudflare.com/learning/dns/what-is-dns/"],
        ["MDN: TLS", "https://developer.mozilla.org/en-US/docs/Web/Security/Transport_Layer_Security"],
      ],
    },
    {
      slug: "ssh",
      title: "SSH",
      group: "Networking",
      depth: "standard",
      covers: ["SSH"],
      summary: "An encrypted shell on a remote machine, and the standard way to run a command somewhere else.",
      why: "It is how you get into a server, how deploys reach it, and how Git pushes.",
      ideas: [
        "Key-based auth: a private key stays on your machine, the public key goes in authorized_keys.",
        "~/.ssh/config names hosts, so ssh prod is one word.",
        "ssh -L forwards a port through the connection, which is how you reach a private database.",
        "Disable password login on any internet-facing server.",
      ],
      code: `# ~/.ssh/config
Host prod
  HostName 203.0.113.10
  User deploy
  IdentityFile ~/.ssh/prod_ed25519
  IdentitiesOnly yes`,
      language: "bash",
      mistakes: [
        "Sharing a private key between people. Each person gets their own.",
        "Leaving root login with a password enabled.",
      ],
      sources: [["SSH.com: the story and the docs", "https://www.ssh.com/academy/ssh"]],
    },
    {
      slug: "email-delivery",
      title: "Email delivery and DNS records",
      group: "Networking",
      depth: "standard",
      covers: ["White / Grey Listing", "SMTP", "DMARC", "IMAP", "SPF", "POP3S", "Domain Keys"],
      summary: "How mail is sent, and the DNS records that stop it landing in spam.",
      why: "If your product sends any email, these records decide whether anyone sees it.",
      ideas: [
        "SMTP sends. IMAP and POP3 read a mailbox.",
        "SPF lists the servers allowed to send for your domain.",
        "DKIM signs the message so it can be checked.",
        "DMARC tells receivers what to do when SPF or DKIM fails.",
        "Greylisting delays unknown senders. Retrying is part of the protocol.",
      ],
      mistakes: ["Setting DMARC to reject before checking SPF and DKIM pass, which blocks real mail."],
      sources: [
        ["Cloudflare: DMARC", "https://www.cloudflare.com/learning/dns/dns-records/dns-dmarc-record/"],
        ["Google: email sender guidelines", "https://support.google.com/mail/answer/81126"],
      ],
    },
    {
      slug: "proxies-and-firewalls",
      title: "Proxies and firewalls",
      group: "Networking",
      depth: "brief",
      covers: ["Forward Proxy", "Firewall"],
      summary: "A proxy forwards traffic for a client. A firewall decides which traffic is allowed at all.",
      why: "They are how you restrict egress from a server and how you keep ports closed that should never be open.",
      ideas: [
        "A forward proxy sits in front of clients. A reverse proxy sits in front of servers.",
        "Firewall rules should default to deny, then open what is needed.",
        "Security groups in the cloud are firewalls. Same idea, different console.",
      ],
      mistakes: ["Opening 0.0.0.0/0 on a database port."],
      sources: [["Cloudflare: what is a firewall?", "https://www.cloudflare.com/learning/security/what-is-a-firewall/"]],
    },
    {
      slug: "web-servers-and-proxies",
      title: "Web servers, load balancers and proxies",
      group: "Serving",
      depth: "core",
      covers: ["What is and how to setup X ?", "Nginx", "Tomcat", "Apache", "Caddy", "IIS", "Caching Server", "Load Balancer", "Reverse Proxy"],
      summary: "The layer in front of your app that accepts connections, serves files and spreads traffic.",
      why: "It is where TLS, compression, caching and routing happen, so your app can stay small.",
      ideas: [
        "A reverse proxy forwards to your app. Nginx is the usual one, Caddy is the easiest for TLS.",
        "A load balancer spreads requests across instances and takes unhealthy ones out.",
        "A caching layer in front of the app serves repeated responses without touching it.",
        "Tomcat and IIS are application servers, not just proxies: Java and .NET respectively.",
        "Health checks decide whether an instance gets traffic. Make them cheap and honest.",
      ],
      example:
        "Nginx terminates TLS, serves /static from disk, and proxies /api to localhost:3000 with a 60-second timeout. The app never sees a TLS handshake.",
      code: `server {
  listen 443 ssl;
  server_name example.com;

  location /static/ { root /srv; expires 1y; }
  location / { proxy_pass http://127.0.0.1:3000; proxy_read_timeout 60s; }
}`,
      language: "nginx",
      mistakes: [
        "A health check that returns 200 even when the database is down.",
        "No timeouts configured, so a slow upstream holds connections open forever.",
      ],
      sources: [
        ["nginx docs", "https://nginx.org/en/docs/"],
        ["Caddy docs", "https://caddyserver.com/docs/"],
      ],
      diagram: d.flow("A request through the edge", ["Client", "TLS terminates at the proxy", "Static files served from disk", "Other requests proxied", "Load balancer picks an instance", "App responds"]),
    },
    {
      slug: "containers",
      title: "Containers",
      group: "Serving",
      depth: "core",
      covers: ["Containers", "Docker", "LXC"],
      summary: "A package of your app and its runtime that runs the same on your laptop and on the server.",
      why: "It removes 'works on my machine' and makes a deploy a single artifact.",
      ideas: [
        "A container shares the host kernel. A virtual machine has its own.",
        "An image is the built artifact. A container is a running image.",
        "Layer caching makes rebuilds fast if you copy package files before the source.",
        "Run one process per container, as a non-root user, with a small base image.",
        "LXC is a system container: closer to a lightweight VM.",
      ],
      code: `FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
USER node
CMD ["node", "server.js"]`,
      language: "dockerfile",
      mistakes: [
        "Copying node_modules into the image.",
        "Running as root inside the container.",
        "A 2GB image because the build tools were never removed.",
      ],
      sources: [
        ["Docker: get started", "https://docs.docker.com/get-started/"],
        ["Docker: best practices", "https://docs.docker.com/build/building/best-practices/"],
      ],
      diagram: d.compare("Container versus virtual machine", "Container", ["Shares the host kernel", "Megabytes", "Starts in milliseconds"], "Virtual machine", ["Own kernel", "Gigabytes", "Starts in seconds"]),
    },
    {
      slug: "cloud-providers",
      title: "Cloud providers",
      group: "Cloud",
      depth: "standard",
      covers: ["Cloud Providers", "AWS", "Azure", "Google Cloud", "Digital Ocean", "Alibaba Cloud", "Hetzner", "Heroku"],
      summary: "Rented compute, storage and managed services, billed by the second.",
      why: "Almost every product runs on one, and the bill is a design decision.",
      ideas: [
        "AWS has the widest catalogue and the most complexity. Azure leads in enterprises, GCP in data tooling.",
        "Digital Ocean and Hetzner are cheap and simple: a server and a firewall.",
        "Heroku made 'git push to deploy' normal. Now mostly a niche.",
        "Managed databases cost more and save you from 3am patching.",
        "Set a budget alert on day one.",
      ],
      mistakes: ["Leaving a load balancer and a NAT gateway running in a test account for a year."],
      sources: [
        ["AWS: well-architected framework", "https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html"],
        ["Google Cloud: architecture framework", "https://cloud.google.com/architecture/framework"],
      ],
    },
    {
      slug: "serverless-platforms",
      title: "Serverless platforms",
      group: "Cloud",
      depth: "standard",
      covers: ["Serverless", "Vercel", "Cloudflare", "Azure Functions", "AWS Lambda", "Netlify", "Render", "Railway", "GCP Functions"],
      summary: "Run code or serve a site without managing a machine, and pay per request.",
      why: "For a small product it is the cheapest way to be online with TLS and a CDN.",
      ideas: [
        "Vercel and Netlify build from Git and serve from an edge network. Great for frontends.",
        "Cloudflare Workers run at the edge with very low latency and limits to match.",
        "Lambda and Cloud Functions run a function per event, with a time limit.",
        "Render and Railway run a normal container, which suits a long-lived server.",
        "Cold starts and execution limits decide what fits.",
      ],
      mistakes: ["Putting a long background job in a function with a 10-second limit."],
      sources: [
        ["Vercel docs", "https://vercel.com/docs"],
        ["Cloudflare Workers docs", "https://developers.cloudflare.com/workers/"],
      ],
    },
    {
      slug: "kubernetes",
      title: "Kubernetes and orchestration",
      group: "Cloud",
      depth: "standard",
      covers: ["Kubernetes", "Container Orchestration", "GKE / EKS / AKS", "AWS ECS / Fargate", "Docker Swarm", "OpenShift"],
      summary: "A system that keeps the containers you asked for running, restarts them, and routes traffic to them.",
      why: "It is the default for anything with more than a couple of services, and it is also a lot of work.",
      ideas: [
        "A Pod is one or more containers. A Deployment keeps a number of Pods alive.",
        "A Service gives Pods a stable name and balances across them.",
        "An Ingress routes outside traffic in. ConfigMaps and Secrets hold configuration.",
        "GKE, EKS and AKS are the managed versions. OpenShift adds a platform on top.",
        "ECS and Fargate are AWS's simpler container options. Docker Swarm is mostly legacy.",
        "If you have one service, a container on a VM is cheaper and simpler.",
      ],
      mistakes: [
        "Adopting Kubernetes with no one on the team who can debug a networking issue in it.",
        "No resource requests or limits, so one Pod starves the node.",
      ],
      sources: [
        ["Kubernetes docs", "https://kubernetes.io/docs/home/"],
        ["Kubernetes: concepts", "https://kubernetes.io/docs/concepts/"],
      ],
      diagram: d.branch("The pieces you touch first", "Kubernetes", ["Deployment: keep N pods running", "Service: a stable address", "Ingress: bring traffic in", "ConfigMap and Secret: settings", "Namespace: a fence between environments"]),
    },
    {
      slug: "provisioning",
      title: "Infrastructure as code",
      group: "Infrastructure",
      depth: "core",
      covers: ["Provisioning", "Terraform", "Pulumi", "AWS CDK", "CloudFormation"],
      summary: "Describing your servers, networks and databases in files, so they can be recreated and reviewed.",
      why: "Clicking in a console gives you infrastructure nobody can reproduce and nobody remembers creating.",
      ideas: [
        "Terraform is the common choice: one language, many providers, a plan before it applies.",
        "State is how Terraform knows what exists. Keep it in a remote backend with locking.",
        "Pulumi and CDK let you write the same thing in a real language.",
        "CloudFormation is AWS-only and native, which is either a feature or a trap.",
        "Always read the plan. Deletion of a database is one line away.",
      ],
      code: `resource "aws_s3_bucket" "assets" {
  bucket = "pathforge-assets"
  tags   = { env = "prod" }
}`,
      language: "hcl",
      mistakes: [
        "State files in Git, which contain secrets in plain text.",
        "Two people applying at once with no lock.",
      ],
      sources: [
        ["Terraform docs", "https://developer.hashicorp.com/terraform/docs"],
        ["Pulumi docs", "https://www.pulumi.com/docs/"],
      ],
      diagram: d.flow("The Terraform loop", ["Write the config", "terraform init", "terraform plan: what would change", "Read the plan", "terraform apply", "State is updated"]),
    },
    {
      slug: "configuration-management",
      title: "Configuration management",
      group: "Infrastructure",
      depth: "standard",
      covers: ["Configuration Management", "Ansible", "Chef", "Puppet", "Salt"],
      summary: "Making a machine's setup a file, so a new machine ends up the same as the old one.",
      why: "It is the difference between a server you can rebuild and a pet you are afraid to touch.",
      ideas: [
        "Ansible runs over SSH with no agent. Easiest to start.",
        "Chef and Puppet use an agent that checks in and enforces a state.",
        "Salt is fast and event-driven, common in large fleets.",
        "Idempotent means running it twice is safe. That is the whole requirement.",
        "Modern teams often bake an image instead and skip this layer.",
      ],
      mistakes: ["A playbook that appends to a config file on every run."],
      sources: [["Ansible docs", "https://docs.ansible.com/ansible/latest/index.html"]],
    },
    {
      slug: "gitops",
      title: "GitOps",
      group: "Infrastructure",
      depth: "standard",
      covers: ["GitOps", "ArgoCD", "FluxCD", "ESO"],
      summary: "The cluster continuously pulls its desired state from Git, instead of you pushing changes to it.",
      why: "The repository becomes the only record of what is deployed, and drift gets corrected automatically.",
      ideas: [
        "ArgoCD and Flux watch a repo and apply differences.",
        "A revert in Git is a rollback. That is the appeal.",
        "External Secrets Operator (ESO) pulls secrets from a vault into the cluster.",
        "Someone still has to review the pull request. GitOps does not review itself.",
      ],
      mistakes: ["Letting one person kubectl apply to production, which puts the cluster out of sync with Git."],
      sources: [["Argo CD docs", "https://argo-cd.readthedocs.io/en/stable/"]],
    },
    {
      slug: "secrets",
      title: "Secrets management",
      group: "Infrastructure",
      depth: "core",
      covers: ["Secret Management", "Vault", "Sealed Secrets", "Cloud Specific Tools"],
      summary: "Keeping keys, tokens and passwords out of code, and getting them to the process that needs them.",
      why: "One committed key is a full incident: rotate everything, tell the customer, write the postmortem.",
      ideas: [
        "Environment variables are the minimum. Never in the repo.",
        "Vault and cloud secret managers (AWS Secrets Manager, GCP Secret Manager) give rotation and audit logs.",
        "Sealed Secrets encrypts a secret so it can be committed safely.",
        "Rotate on a schedule, and immediately when someone leaves.",
        "Scan the repo for keys. A pre-commit hook is cheaper than a breach.",
      ],
      mistakes: [
        "A .env file committed 'just for staging'.",
        "The same database password in staging and production.",
      ],
      sources: [
        ["HashiCorp Vault docs", "https://developer.hashicorp.com/vault/docs"],
        ["The Twelve-Factor App: config", "https://12factor.net/config"],
      ],
      diagram: d.flow("How a secret reaches the app", ["Stored in a vault", "App authenticates to the vault", "Secret fetched at start", "Held in memory", "Rotated without a redeploy"]),
    },
    {
      slug: "ci-cd-tools",
      title: "CI/CD tools",
      group: "Delivery",
      depth: "core",
      covers: ["CI / CD Tools", "GitHub Actions", "GitLab CI", "Jenkins", "Circle CI", "Octopus Deploy", "TeamCity", "Buildkite"],
      summary: "The pipeline that builds, tests and deploys on every push.",
      why: "It is the mechanism that makes a deploy a routine instead of an event.",
      ideas: [
        "GitHub Actions: workflows in .github/workflows, runners provided, huge marketplace.",
        "GitLab CI: .gitlab-ci.yml, integrated with the repo and registry.",
        "Jenkins: self-hosted and infinitely flexible, which is also its problem.",
        "Keep the pipeline under ten minutes. Cache dependencies, run jobs in parallel.",
        "Fail closed: a red build must block the merge.",
      ],
      code: `name: ci
on: [push]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm test`,
      language: "yaml",
      mistakes: [
        "Secrets printed in logs by a verbose command.",
        "Deploying from a laptop when a pipeline already exists.",
      ],
      sources: [
        ["GitHub Actions docs", "https://docs.github.com/en/actions"],
        ["GitLab CI docs", "https://docs.gitlab.com/ee/ci/"],
      ],
    },
    {
      slug: "artifacts",
      title: "Artifacts and file transfer",
      group: "Delivery",
      depth: "brief",
      covers: ["Artifact Management", "Artifactory", "Nexus", "Cloud Smith", "FTP / SFTP"],
      summary: "Where the built thing is stored, versioned and fetched from.",
      why: "A deploy should pull a known artifact, not rebuild from whatever the branch looked like.",
      ideas: [
        "A registry stores images with tags. Never deploy the :latest tag.",
        "Artifactory and Nexus are general artifact stores: npm, Maven, Docker, all in one.",
        "SFTP still moves files to a legacy host. It is not a deployment strategy.",
        "Build once, promote the same artifact through environments.",
      ],
      mistakes: ["Deploying :latest, then being unable to say what is running."],
      sources: [["Docker: registry docs", "https://docs.docker.com/registry/"]],
    },
    {
      slug: "sops",
      title: "Runbooks and procedures",
      group: "Delivery",
      depth: "brief",
      covers: ["SOPs"],
      summary: "A written procedure for the things you only do occasionally, so nobody improvises at 3am.",
      why: "The person on call is often not the person who set it up.",
      ideas: [
        "Write the steps, the expected output and what to do if it differs.",
        "Include how to roll back, and who to call.",
        "Update it during the incident, not after, or it never happens.",
      ],
      mistakes: ["A runbook nobody has run since it was written."],
      sources: [["Google SRE: on-call", "https://sre.google/sre-book/being-on-call/"]],
    },
    {
      slug: "monitoring",
      title: "Infrastructure monitoring",
      group: "Observability",
      depth: "core",
      covers: ["Infrastructure Monitoring", "Zabbix", "Prometheus", "Datadog", "Grafana"],
      summary: "Numbers over time, and an alert when one of them crosses a line that matters.",
      why: "Without it, the first report of an outage comes from a customer.",
      ideas: [
        "Prometheus scrapes metrics and stores time series. Grafana draws them.",
        "Datadog is the hosted all-in-one. Zabbix is the older self-hosted one.",
        "Alert on symptoms: error rate, latency, saturation. Not on CPU alone.",
        "Every alert needs a runbook link and an owner.",
        "Page for things that need action now. Everything else is a dashboard.",
      ],
      code: `# Alert when 5xx rate passes 2% for 5 minutes
sum(rate(http_requests_total{status=~"5.."}[5m]))
  / sum(rate(http_requests_total[5m])) > 0.02`,
      language: "promql",
      mistakes: [
        "Alert fatigue: 40 alerts a day means everyone ignores all 40.",
        "No alert on certificate expiry, which takes the whole site down.",
      ],
      sources: [
        ["Prometheus docs", "https://prometheus.io/docs/introduction/overview/"],
        ["Google SRE: monitoring", "https://sre.google/sre-book/monitoring-distributed-systems/"],
      ],
    },
    {
      slug: "logs",
      title: "Log management",
      group: "Observability",
      depth: "standard",
      covers: ["Logs Management", "Elastic Stack", "Graylog", "Splunk", "Papertrail", "Loki"],
      summary: "Collecting logs from every machine in one searchable place.",
      why: "Reading six servers one SSH session at a time is not debugging.",
      ideas: [
        "Log JSON, with a request id, so one request can be followed across services.",
        "Elastic Stack (Elasticsearch, Logstash, Kibana) is the classic. Loki is the lighter option that pairs with Grafana.",
        "Splunk is powerful and expensive. Papertrail is small and cheap.",
        "Set retention. Logs fill disks.",
        "Never log passwords, tokens or full card numbers.",
      ],
      mistakes: ["Unstructured logs with no timestamp format, which are impossible to correlate."],
      sources: [["Grafana Loki docs", "https://grafana.com/docs/loki/latest/"]],
    },
    {
      slug: "tracing",
      title: "Tracing and observability",
      group: "Observability",
      depth: "standard",
      covers: ["Observability", "Jaeger", "New Relic", "OpenTelemetry", "Dynatrace"],
      summary: "Following one request across every service it touches, with the time spent in each.",
      why: "In a distributed system, 'it is slow' is a question only a trace can answer.",
      ideas: [
        "A trace is a tree of spans. Each span is one operation with a duration.",
        "OpenTelemetry is the vendor-neutral standard for traces, metrics and logs.",
        "Jaeger is the open-source trace viewer. New Relic and Dynatrace are the commercial platforms.",
        "Propagate the trace id in headers, or the trace stops at the first service.",
        "Sample. Tracing everything is expensive.",
      ],
      mistakes: ["Instrumenting only the frontend, so the slow part is invisible."],
      sources: [
        ["OpenTelemetry docs", "https://opentelemetry.io/docs/"],
        ["Jaeger docs", "https://www.jaegertracing.io/docs/"],
      ],
    },
    {
      slug: "service-mesh",
      title: "Service mesh",
      group: "Architecture",
      depth: "brief",
      covers: ["Service Mesh", "Istio", "Consul", "Linkerd", "Envoy"],
      summary: "A sidecar proxy next to every service that handles retries, mTLS and traffic splitting.",
      why: "It moves the network concerns out of your code and into the platform.",
      ideas: [
        "Envoy is the proxy. Istio and Linkerd configure it for you.",
        "You get mTLS between services, retries, timeouts and canary routing without changing app code.",
        "It is a lot of moving parts. Worth it at dozens of services, painful at three.",
        "Consul also does service discovery and configuration.",
      ],
      mistakes: ["Adding a mesh before the team can read a trace."],
      sources: [["Istio docs", "https://istio.io/latest/docs/"]],
    },
    {
      slug: "cloud-design-patterns",
      title: "Cloud design patterns",
      group: "Architecture",
      depth: "standard",
      covers: ["Cloud Design Patterns", "Availability", "Data Management", "Design and Implementation", "Management and Monitoring"],
      summary: "Named solutions to the recurring problems of distributed systems: retries, queues, caches, failover.",
      why: "Naming the pattern is how a team agrees on a design in one sentence.",
      ideas: [
        "Availability: multiple instances across zones, health checks, failover.",
        "Data management: CQRS, event sourcing, cache-aside, sharding.",
        "Design: queue-based load levelling, circuit breaker, bulkhead, sidecar.",
        "Management: health endpoints, deployment stamps, external configuration.",
        "Every pattern is a tradeoff. Write down which one you accepted.",
      ],
      mistakes: ["Adding patterns to look sophisticated, then owning three systems nobody understands."],
      sources: [["Azure: cloud design patterns", "https://learn.microsoft.com/en-us/azure/architecture/patterns/"]],
      diagram: d.branch("Patterns you will actually use", "Cloud patterns", ["Circuit breaker: stop calling a dead service", "Queue-based load levelling: absorb spikes", "Cache-aside: read through a cache", "Bulkhead: isolate a failing part", "Retry with backoff: handle the blip"]),
    },
  ],
});
