import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

const manyToOne = `@Entity
public class Review {

    @Id
    @GeneratedValue
    private Long id;

    private String comment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id")   // the actual foreign key column
    private Product product;           // Review is the OWNING side
}

@Entity
public class Product {

    @Id
    @GeneratedValue
    private Long id;

    private String name;

    @OneToMany(mappedBy = "product")   // "product" = the field on Review
    private List<Review> reviews;       // Product is the INVERSE side
}`

const manyToMany = `@Entity
public class Order {
    @Id @GeneratedValue
    private Long id;

    @ManyToMany
    @JoinTable(
        name = "order_products",
        joinColumns = @JoinColumn(name = "order_id"),
        inverseJoinColumns = @JoinColumn(name = "product_id")
    )
    private Set<Product> products;
}`

const helperMethod = `@Entity
public class Product {
    @OneToMany(mappedBy = "product")
    private List<Review> reviews = new ArrayList<>();

    // Keeps BOTH sides in sync in one call —
    // callers should use this, never touch reviews.add() directly.
    public void addReview(Review review) {
        reviews.add(review);
        review.setProduct(this);
    }
}`

export default function EntitiesRelationshipsLesson() {
  return (
    <>
      <p>
        A single entity mapped to a single table only gets you so far. Real data is relational — a product has
        reviews, an order has products, a product belongs to a category. Modeling those relationships is where most
        of the sharp edges in JPA actually live.
      </p>

      <h2>The owning side vs the inverse side</h2>
      <p>
        In a database, a foreign key lives on exactly one table — <code>Review</code> has a{" "}
        <code>product_id</code> column, not the other way around. JPA mirrors that: the side that actually owns the
        foreign key column is the <strong>owning side</strong>, and it's the one that controls what gets written to
        the database. The other side — <code>Product</code>'s list of reviews — is the <strong>inverse side</strong>,
        purely a convenience for navigating the relationship in Java.
      </p>
      <CodeBlock filename="Review.java + Product.java" code={manyToOne} />

      <AnalogyCard title="The owning side is the signature on a contract; the inverse side is your filed copy.">
        Two parties can both hold a copy of an agreement, but only one signed original actually has legal effect —
        that's the source of truth. Your own filed copy (the inverse side) is useful to look things up, but changing
        it doesn't change the actual agreement. Only updating the owning side's foreign key changes what's actually
        stored in the database.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>One entity holds the actual foreign key (the owning side); the other just has a convenient list for looking things up (the inverse side).</p>}
        developer={
          <p>
            <code>@JoinColumn</code> marks the owning side — the entity whose table has the actual foreign key
            column. <code>mappedBy</code> on the other side tells JPA "don't create a column here, this relationship
            is already mapped by that field over there," making it purely for reading, not writing.
          </p>
        }
        interview={
          <p>
            Only changes made through the owning side are ever flushed to the database. Adding an item to the
            inverse side's collection alone (<code>product.getReviews().add(review)</code>, without also setting{" "}
            <code>review.setProduct(product)</code>) leaves the in-memory object graph looking correct, but nothing
            is persisted — the classic, confusing symptom of getting owning/inverse backwards.
          </p>
        }
      />

      <h2>Many-to-many needs a join table</h2>
      <p>
        An order can contain many products, and a product can appear on many orders — neither side can hold a single
        foreign key for this. A join table (<code>order_products</code>, with two foreign key columns) bridges them.
      </p>
      <CodeBlock filename="Order.java" code={manyToMany} />

      <h2>Keeping both sides in sync</h2>
      <p>
        Because Java holds two separate references (the list on <code>Product</code>, the single reference on{" "}
        <code>Review</code>), it's easy to update one and forget the other. A small helper method on the entity
        avoids the mistake entirely.
      </p>
      <CodeBlock filename="Product.java (excerpt)" code={helperMethod} />

      <Callout variant="warning" title="Lazy loading and the N+1 problem, briefly">
        <code>fetch = FetchType.LAZY</code> means the related data isn't loaded until you actually access it —
        good for performance by default, but looping over a list of products and touching{" "}
        <code>product.getReviews()</code> on each one triggers one query per product. This is the N+1 problem, and
        it's common enough that most JPA-heavy codebases hit it eventually — the fix (fetching everything in one
        query up front) is covered in depth in the next lesson.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="a two-way @ToString creating infinite recursion"
        wrong={`@Entity\npublic class Product {\n    @OneToMany(mappedBy = "product")\n    private List<Review> reviews;\n    // Lombok @Data generates toString() that\n    // calls Review.toString(), which calls\n    // Product.toString() again... StackOverflowError\n}`}
        right={`Exclude relationship fields from toString()\n(or write toString() manually, without them).`}
        explanation={
          <p>
            A bidirectional relationship where both sides' <code>toString()</code> methods print the other side
            recurses forever. This is a very common, very confusing first encounter with bidirectional mappings —
            exclude relationship fields from generated <code>toString()</code>/<code>equals()</code>/<code>hashCode()</code>{" "}
            methods as a rule of thumb.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="You call product.getReviews().add(newReview) but never call newReview.setProduct(product). What happens when you save?"
        options={[
          { id: "a", text: "The review is saved and correctly linked to the product" },
          { id: "b", text: "Nothing is persisted, because Product is the inverse side of this relationship" },
          { id: "c", text: "An exception is thrown immediately" },
          { id: "d", text: "The relationship is saved, but backwards" },
        ]}
        correctId="b"
        explanation="Only the owning side (Review, which holds the foreign key via @JoinColumn) actually gets written to the database. Updating just the inverse side's collection changes the in-memory object graph but persists nothing."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Identify the owning side"
        hint={<p>Whichever entity's table would need the foreign key column in the actual database schema is the owning side.</p>}
      >
        An <code>Employee</code> belongs to one <code>Department</code>; a <code>Department</code> has many{" "}
        <code>Employee</code>s. Which entity should have <code>@JoinColumn</code>, and which should have{" "}
        <code>mappedBy</code>?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why does JPA distinguish an 'owning side' at all — why not just let either side control the relationship?"
        answer={
          <p>
            Because the underlying relational schema only has one place for a foreign key to live — a{" "}
            <code>Review</code> row genuinely has one <code>product_id</code> column, full stop. JPA's owning/inverse
            distinction is just an honest reflection of that reality: one entity's mapping corresponds directly to an
            actual database column (<code>@JoinColumn</code>), while the other side's mapping (<code>mappedBy</code>)
            is a pure Java convenience that tells Hibernate "don't try to write a column for this — go look at the
            other entity's mapping to find the real foreign key." Without that distinction, Hibernate would have no
            way to know which side's changes should actually generate SQL.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "The owning side holds the actual foreign key (@JoinColumn) and controls what's written to the database.",
          "The inverse side (mappedBy) is a read convenience — changes to it alone are never persisted.",
          "@ManyToMany needs a join table, mapped with @JoinTable and two sets of join columns.",
          "A helper method that updates both sides at once avoids the most common bidirectional-relationship bug.",
          "Lazy-loaded collections accessed in a loop cause the N+1 query problem — covered in depth next lesson.",
        ]}
      />
    </>
  )
}
