export type SkillCategory =
  | "Cloud & Infrastructure"
  | "Data & Analytics"
  | "Engineering"
  | "Security & Operations"
  | "Architecture & Delivery"
  | "Customer & Leadership";

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  /** Case-insensitive phrases. A trailing plural "s" is accepted. */
  aliases: string[];
  /** Case-sensitive patterns for names that are also ordinary words. Must use the g flag. */
  patterns?: RegExp[];
}

export const CATEGORIES: SkillCategory[] = [
  "Cloud & Infrastructure",
  "Data & Analytics",
  "Engineering",
  "Security & Operations",
  "Architecture & Delivery",
  "Customer & Leadership",
];

export const SKILLS: Skill[] = [
  // Cloud & Infrastructure
  { id: "aws", name: "AWS", category: "Cloud & Infrastructure", aliases: ["aws", "amazon web services"] },
  { id: "lambda", name: "AWS Lambda", category: "Cloud & Infrastructure", aliases: ["aws lambda"], patterns: [/(?<![A-Za-z0-9])Lambda(?![A-Za-z0-9])(?!\s+(?:[Ee]xpression|[Cc]alculus|EXPRESSION|CALCULUS))/g] },
  { id: "s3", name: "Amazon S3", category: "Cloud & Infrastructure", aliases: ["amazon s3", "s3"] },
  { id: "ec2", name: "Amazon EC2", category: "Cloud & Infrastructure", aliases: ["amazon ec2", "ec2"] },
  { id: "dynamodb", name: "DynamoDB", category: "Cloud & Infrastructure", aliases: ["dynamodb", "dynamo db"] },
  { id: "apigateway", name: "API Gateway", category: "Cloud & Infrastructure", aliases: ["api gateway", "apigateway"] },
  { id: "cloudfront", name: "CloudFront", category: "Cloud & Infrastructure", aliases: ["cloudfront"] },
  { id: "iam", name: "IAM", category: "Cloud & Infrastructure", aliases: ["aws iam", "iam", "identity and access management"] },
  { id: "cognito", name: "Amazon Cognito", category: "Cloud & Infrastructure", aliases: ["amazon cognito", "cognito"] },
  { id: "cdk", name: "AWS CDK", category: "Cloud & Infrastructure", aliases: ["aws cdk", "cdk", "cloud development kit"] },
  { id: "cloudformation", name: "CloudFormation", category: "Cloud & Infrastructure", aliases: ["cloudformation", "cloud formation"] },
  { id: "cloudwatch", name: "CloudWatch", category: "Cloud & Infrastructure", aliases: ["cloudwatch", "cloud watch"] },
  { id: "bedrock", name: "Amazon Bedrock", category: "Cloud & Infrastructure", aliases: ["amazon bedrock", "bedrock"] },
  { id: "textract", name: "Amazon Textract", category: "Cloud & Infrastructure", aliases: ["amazon textract", "textract"] },
  { id: "stepfunctions", name: "Step Functions", category: "Cloud & Infrastructure", aliases: ["step functions", "aws step functions"] },
  { id: "eventbridge", name: "EventBridge", category: "Cloud & Infrastructure", aliases: ["eventbridge", "event bridge"] },
  { id: "sns", name: "Amazon SNS", category: "Cloud & Infrastructure", aliases: ["amazon sns", "sns", "simple notification service"] },
  { id: "sqs", name: "Amazon SQS", category: "Cloud & Infrastructure", aliases: ["amazon sqs", "sqs", "simple queue service"] },
  { id: "ecs", name: "Amazon ECS", category: "Cloud & Infrastructure", aliases: ["amazon ecs", "ecs", "elastic container service"] },
  { id: "eks", name: "Amazon EKS", category: "Cloud & Infrastructure", aliases: ["amazon eks", "eks", "elastic kubernetes service"] },
  { id: "rds", name: "Amazon RDS", category: "Cloud & Infrastructure", aliases: ["amazon rds", "rds", "relational database service"] },
  { id: "aurora", name: "Amazon Aurora", category: "Cloud & Infrastructure", aliases: ["amazon aurora", "aurora"] },
  { id: "amplify", name: "AWS Amplify", category: "Cloud & Infrastructure", aliases: ["aws amplify", "amplify"] },
  { id: "vpc", name: "VPC networking", category: "Cloud & Infrastructure", aliases: ["amazon vpc", "vpc", "virtual private cloud"] },
  { id: "route53", name: "Route 53", category: "Cloud & Infrastructure", aliases: ["route 53", "route53"] },
  { id: "serverless", name: "Serverless", category: "Cloud & Infrastructure", aliases: ["serverless", "serverless architecture"] },
  { id: "containers", name: "Containers", category: "Cloud & Infrastructure", aliases: ["container", "containerisation", "containerization"] },
  { id: "docker", name: "Docker", category: "Cloud & Infrastructure", aliases: ["docker"] },
  { id: "kubernetes", name: "Kubernetes", category: "Cloud & Infrastructure", aliases: ["kubernetes", "k8s"] },
  { id: "terraform", name: "Terraform", category: "Cloud & Infrastructure", aliases: ["terraform"] },
  { id: "linux", name: "Linux", category: "Cloud & Infrastructure", aliases: ["linux", "unix"] },
  { id: "networking", name: "Networking", category: "Cloud & Infrastructure", aliases: ["networking", "tcp/ip", "dns", "load balancing", "load balancer"] },
  { id: "ha", name: "High availability", category: "Cloud & Infrastructure", aliases: ["high availability", "highly available", "fault tolerant", "fault tolerance"] },
  { id: "dr", name: "Disaster recovery", category: "Cloud & Infrastructure", aliases: ["disaster recovery", "rto", "rpo", "backup and restore"] },

  // Data & Analytics
  { id: "sql", name: "SQL", category: "Data & Analytics", aliases: ["sql", "postgresql", "mysql"] },
  { id: "nosql", name: "NoSQL", category: "Data & Analytics", aliases: ["nosql", "nosql data modelling", "nosql data modeling"] },
  { id: "datamodelling", name: "Data modelling", category: "Data & Analytics", aliases: ["data modelling", "data modeling", "data model"] },
  { id: "etl", name: "ETL", category: "Data & Analytics", aliases: ["etl", "elt", "data pipeline", "data pipelines"] },
  { id: "athena", name: "Amazon Athena", category: "Data & Analytics", aliases: ["amazon athena", "athena"] },
  { id: "redshift", name: "Amazon Redshift", category: "Data & Analytics", aliases: ["amazon redshift", "redshift"] },
  { id: "glue", name: "AWS Glue", category: "Data & Analytics", aliases: ["aws glue", "glue etl"] },
  { id: "kinesis", name: "Amazon Kinesis", category: "Data & Analytics", aliases: ["amazon kinesis", "kinesis"] },
  { id: "opensearch", name: "OpenSearch", category: "Data & Analytics", aliases: ["opensearch", "elasticsearch"] },
  { id: "vectordb", name: "Vector search", category: "Data & Analytics", aliases: ["vector search", "vector database", "vector store", "embeddings", "semantic search"] },
  { id: "rag", name: "RAG", category: "Data & Analytics", aliases: ["rag", "retrieval augmented generation", "retrieval-augmented generation"] },
  { id: "analytics", name: "Data analytics", category: "Data & Analytics", aliases: ["data analytics", "business intelligence", "analytics"] },
  { id: "python-data", name: "Data analysis with Python", category: "Data & Analytics", aliases: ["pandas", "numpy", "data analysis"] },

  // Engineering
  { id: "python", name: "Python", category: "Engineering", aliases: ["python", "python3"] },
  { id: "typescript", name: "TypeScript", category: "Engineering", aliases: ["typescript"] },
  { id: "javascript", name: "JavaScript", category: "Engineering", aliases: ["javascript", "java script", "es6"] },
  { id: "java", name: "Java", category: "Engineering", aliases: ["java", "java 8", "java 11", "java 17"] },
  { id: "go", name: "Go", category: "Engineering", aliases: ["golang", "go programming", "go language"], patterns: [/(?<![A-Za-z0-9])Go(?![A-Za-z0-9])(?!-(?:to|getter|live)\b)(?!\s+(?:to|beyond|ahead|live|through)\b)(?!\s+for\s+it\b)/g] },
  { id: "csharp", name: "C# / .NET", category: "Engineering", aliases: ["c#", ".net", "dotnet", "asp.net"] },
  { id: "cpp", name: "C++", category: "Engineering", aliases: ["c++", "cpp"] },
  { id: "react", name: "React", category: "Engineering", aliases: ["react.js", "reactjs", "react app", "react component"], patterns: [/(?<![A-Za-z0-9])React(?![A-Za-z0-9])(?!\s+to\b)/g] },
  { id: "nodejs", name: "Node.js", category: "Engineering", aliases: ["node.js", "nodejs", "node js"] },
  { id: "rest", name: "REST APIs", category: "Engineering", aliases: ["rest api", "restful"], patterns: [/(?<![A-Za-z0-9])REST(?![A-Za-z0-9])/g] },
  { id: "graphql", name: "GraphQL", category: "Engineering", aliases: ["graphql"] },
  { id: "grpc", name: "gRPC", category: "Engineering", aliases: ["grpc"] },
  { id: "microservices", name: "Microservices", category: "Engineering", aliases: ["microservice", "micro service", "microservice architecture"] },
  { id: "eventdriven", name: "Event-driven architecture", category: "Engineering", aliases: ["event-driven", "event driven", "event-driven architecture", "event sourcing"] },
  { id: "distributed", name: "Distributed systems", category: "Engineering", aliases: ["distributed systems", "distributed system", "distributed computing"] },
  { id: "git", name: "Git", category: "Engineering", aliases: ["git", "github", "gitlab", "bitbucket"] },
  { id: "testing", name: "Automated testing", category: "Engineering", aliases: ["unit testing", "unit test", "integration testing", "automated testing", "test automation", "pytest", "junit"] },
  { id: "cicd", name: "CI/CD", category: "Engineering", aliases: ["ci/cd", "cicd", "continuous integration", "continuous delivery", "continuous deployment", "jenkins", "github actions"] },
  { id: "iac", name: "Infrastructure as Code", category: "Engineering", aliases: ["infrastructure as code", "iac", "infrastructure-as-code"] },
  { id: "code-review", name: "Code review", category: "Engineering", aliases: ["code review", "code reviews", "peer review"] },
  { id: "performance", name: "Performance optimisation", category: "Engineering", aliases: ["performance optimisation", "performance optimization", "latency optimisation", "latency optimization", "performance tuning"] },

  // Security & Operations
  { id: "oauth", name: "OAuth / OIDC", category: "Security & Operations", aliases: ["oauth", "oauth2", "oidc", "openid connect"] },
  { id: "saml", name: "SAML / SSO", category: "Security & Operations", aliases: ["saml", "single sign-on", "single sign on", "sso"] },
  { id: "encryption", name: "Encryption", category: "Security & Operations", aliases: ["encryption", "encrypted", "kms", "key management", "encryption at rest"] },
  { id: "security", name: "Security architecture", category: "Security & Operations", aliases: ["security architecture", "application security", "cloud security", "security best practices"] },
  { id: "leastprivilege", name: "Least privilege", category: "Security & Operations", aliases: ["least privilege", "least-privilege", "iam policy", "iam policies"] },
  { id: "threatmodel", name: "Threat modelling", category: "Security & Operations", aliases: ["threat modelling", "threat modeling", "threat model", "stride"] },
  { id: "compliance", name: "Compliance", category: "Security & Operations", aliases: ["compliance", "gdpr", "hipaa", "pci dss", "soc 2", "iso 27001"] },
  { id: "observability", name: "Observability", category: "Security & Operations", aliases: ["observability", "monitoring", "logging", "tracing", "metrics", "prometheus", "grafana"] },
  { id: "incident", name: "Incident response", category: "Security & Operations", aliases: ["incident response", "incident management", "on-call", "oncall", "root cause analysis", "postmortem"] },
  { id: "sre", name: "Site reliability engineering", category: "Security & Operations", aliases: ["site reliability", "sre", "slo", "sli", "error budget"] },
  { id: "devops", name: "DevOps", category: "Security & Operations", aliases: ["devops", "dev ops", "platform engineering"] },
  { id: "finops", name: "FinOps / cost optimisation", category: "Security & Operations", aliases: ["finops", "cost optimisation", "cost optimization", "cost savings", "cost reduction"] },

  // Architecture & Delivery
  { id: "solutionarch", name: "Solution architecture", category: "Architecture & Delivery", aliases: ["solution architecture", "solutions architecture", "solution architect", "solutions architect"] },
  { id: "systemdesign", name: "System design", category: "Architecture & Delivery", aliases: ["system design", "systems design", "software design", "design review"] },
  { id: "apidesign", name: "API design", category: "Architecture & Delivery", aliases: ["api design", "api contract", "api contracts", "api versioning"] },
  { id: "technicaldesign", name: "Technical design documents", category: "Architecture & Delivery", aliases: ["technical design", "design document", "design documents", "hld", "lld", "architecture decision record", "adr"] },
  { id: "migration", name: "Cloud migration", category: "Architecture & Delivery", aliases: ["cloud migration", "migration", "migrations", "modernisation", "modernization", "re-platform", "replatform"] },
  { id: "discovery", name: "Technical discovery", category: "Architecture & Delivery", aliases: ["technical discovery", "discovery", "requirements gathering", "requirements analysis", "workshops"] },
  { id: "stakeholders", name: "Stakeholder management", category: "Architecture & Delivery", aliases: ["stakeholder management", "stakeholder", "stakeholders", "executive communication", "executive presentation"] },
  { id: "roadmaps", name: "Technical roadmaps", category: "Architecture & Delivery", aliases: ["technical roadmap", "roadmap", "roadmaps", "delivery plan", "implementation plan"] },
  { id: "estimation", name: "Estimation and trade-offs", category: "Architecture & Delivery", aliases: ["estimation", "trade-offs", "trade offs", "technical trade-offs", "cost benefit analysis"] },
  { id: "agile", name: "Agile delivery", category: "Architecture & Delivery", aliases: ["agile", "scrum", "kanban", "scaled agile", "sprint planning"], patterns: [/(?<![A-Za-z0-9])SAFe(?![A-Za-z0-9])/g] },
  { id: "projectmanagement", name: "Project delivery", category: "Architecture & Delivery", aliases: ["project management", "programme management", "program management", "project delivery", "delivery management"] },

  // Customer & Leadership
  { id: "customerfacing", name: "Customer-facing engineering", category: "Customer & Leadership", aliases: ["customer-facing", "customer facing", "client-facing", "client facing", "customer engagement"] },
  { id: "presales", name: "Pre-sales / solutioning", category: "Customer & Leadership", aliases: ["pre-sales", "presales", "solutioning", "rfp", "rfi", "proposal", "proposals"] },
  { id: "communication", name: "Technical communication", category: "Customer & Leadership", aliases: ["technical communication", "communication", "communicator", "written communication", "presentation skills", "presenting"] },
  { id: "mentoring", name: "Mentoring", category: "Customer & Leadership", aliases: ["mentoring", "mentor", "coaching", "coached", "mentored"] },
  { id: "leadership", name: "Technical leadership", category: "Customer & Leadership", aliases: ["technical leadership", "tech lead", "lead engineer", "technical lead", "leadership"] },
  { id: "crossfunctional", name: "Cross-functional delivery", category: "Customer & Leadership", aliases: ["cross-functional", "cross functional", "cross-team", "cross team", "collaboration"] },
  { id: "product", name: "Product thinking", category: "Customer & Leadership", aliases: ["product management", "product owner", "product thinking", "customer obsession", "customer requirements"] },
  { id: "ownership", name: "Ownership", category: "Customer & Leadership", aliases: ["ownership", "end-to-end ownership", "end to end ownership", "accountability", "accountable"] },
  { id: "troubleshooting", name: "Troubleshooting", category: "Customer & Leadership", aliases: ["troubleshooting", "debugging", "problem solving", "problem-solving", "technical support"] },
  { id: "documentation", name: "Documentation", category: "Customer & Leadership", aliases: ["documentation", "technical writing", "runbook", "runbooks", "knowledge base"] },
  { id: "partner", name: "Partner management", category: "Customer & Leadership", aliases: ["partner management", "partner onboarding", "partner integration", "channel partner", "system integrator"] },
];

export function getSkill(id: string): Skill | undefined {
  return SKILLS.find((skill) => skill.id === id);
}
