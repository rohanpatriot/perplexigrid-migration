---
inclusion: always
---

# Documentation Standards

## Kiro Documentation Format Requirements

### File Structure and Organization
All documentation must follow Kiro's steering system conventions:

```
.kiro/steering/
├── {topic}-{type}.md           # Steering documents (always included)
├── {feature}-conventions.md    # Development conventions
└── {domain}-architecture.md    # Architecture guidelines
```

### Frontmatter Requirements
Every steering document MUST include frontmatter metadata:

```yaml
---
inclusion: always
---
```

**Alternative Inclusion Types:**
```yaml
---
inclusion: fileMatch
fileMatchPattern: "client/**/*"
---
```

```yaml
---
inclusion: manual
---
```

### File Reference Format
Use Kiro's file reference syntax for cross-references:

```markdown
- Configuration: #[[file:server/supabase/config.toml]]
- API Client: #[[file:client/src/app/api/api.ts]]
- Widget Types: #[[file:client/src/app/dashboard/components/widgets/util/WidgetUtil.ts]]
```

### Code Block Standards
Always specify language for syntax highlighting:

```typescript
// TypeScript examples
interface WidgetTypeMap {
  LineChart: { xAxis: string[]; series: { name: string; data: number[] }[] };
}
```

```sql
-- SQL examples
CREATE POLICY "Users can only access their own projects" 
ON projects FOR ALL 
USING (auth.uid() = user_id);
```

```toml
# Configuration examples
[auth]
jwt_expiry = 3600
enable_signup = true
```

### Section Structure Standards

#### Required Sections for Architecture Documents
1. **Overview**: Brief description and purpose
2. **Core Components**: Main architectural elements
3. **Implementation Patterns**: Code examples and best practices
4. **Configuration**: Setup and configuration details
5. **Performance Considerations**: Optimization guidelines
6. **Reference Files**: Links to implementation files

#### Required Sections for Convention Documents
1. **Naming Conventions**: File, variable, and component naming
2. **File Organization**: Directory structure and patterns
3. **Code Standards**: Formatting and style requirements
4. **Best Practices**: Recommended approaches and patterns
5. **Reference Files**: Links to example implementations

### Documentation Content Guidelines

#### Technical Accuracy
- Include working code examples that can be executed
- Validate all configuration examples
- Test all file references for accuracy
- Ensure version compatibility with current tech stack

#### Practical Examples
- Provide real-world usage scenarios
- Include complete configuration examples
- Show both basic and advanced patterns
- Demonstrate error handling approaches

#### Cross-References
- Link to related steering documents
- Reference actual implementation files
- Connect concepts across different domains
- Maintain consistency with existing documentation

### Documentation Types and Purposes

#### Architecture Guidelines (`*-architecture.md`)
**Purpose**: Comprehensive technical architecture documentation
**Inclusion**: `always` - Referenced across all development tasks
**Content**: System design, component relationships, data flows, integration patterns

#### Development Conventions (`*-conventions.md`)
**Purpose**: Coding standards and development practices
**Inclusion**: `fileMatch` - Applied to specific file patterns
**Content**: Naming conventions, file organization, code standards, best practices

#### Feature Documentation (`*-features.md`)
**Purpose**: Specific feature implementation guidance
**Inclusion**: `manual` - Referenced when working on specific features
**Content**: Feature-specific patterns, implementation details, usage examples

#### Integration Guidelines (`*-integration.md`)
**Purpose**: External service and API integration patterns
**Inclusion**: `always` - Referenced for integration tasks
**Content**: API configurations, authentication patterns, error handling

### Quality Standards

#### Completeness Checklist
- [ ] Frontmatter metadata included
- [ ] All code examples tested and working
- [ ] File references validated and accurate
- [ ] Cross-references to related documents
- [ ] Practical examples for all concepts
- [ ] Error handling and edge cases covered

#### Consistency Requirements
- Use consistent terminology across all documents
- Follow established naming conventions
- Maintain uniform code formatting
- Apply consistent section structures
- Use standardized file reference format

#### Maintenance Guidelines
- Update documentation when implementation changes
- Validate file references during code refactoring
- Review and update examples for new versions
- Ensure cross-references remain accurate
- Test all configuration examples regularly

### Template Examples

#### Basic Steering Document Template
```markdown
---
inclusion: always
---

# {Topic} Guidelines

## Overview
Brief description of the topic and its purpose.

## Core Concepts
### Concept 1
Explanation with code examples.

```typescript
// Working code example
const example = "value";
```

## Implementation Patterns
### Pattern 1
Detailed implementation guidance.

## Reference Files
- Implementation: #[[file:path/to/implementation.ts]]
- Configuration: #[[file:path/to/config.toml]]
```

#### Convention Document Template
```markdown
---
inclusion: fileMatch
fileMatchPattern: "{pattern}/**/*"
---

# {Domain} Development Conventions

## Naming Conventions
- **Files**: PascalCase for components, camelCase for utilities
- **Variables**: camelCase with descriptive names
- **Types**: PascalCase interfaces and types

## File Organization
```
src/
├── {domain}/
│   ├── components/
│   ├── hooks/
│   └── utils/
```

## Code Standards
Specific coding requirements and examples.

## Reference Files
- Example Implementation: #[[file:path/to/example.ts]]
```

This documentation standard ensures all future documentation tasks will follow Kiro's precise format and maintain consistency across the entire project.